"""Cache for Kinerja performance workflows."""

from collections import OrderedDict
from dataclasses import dataclass, field
from threading import RLock
from typing import Any
from app.models.performance_kinerja import PerformanceKinerjaRecord

CACHE_TTL_SECONDS = 300

MAX_CACHED_FILTERS = 64

MAX_CACHED_DERIVED = MAX_CACHED_FILTERS

# Filtered unit trees are much larger than the overview/comparison payloads, so
# keep far fewer of them in memory.
MAX_CACHED_UNIT_TREES = 12

MAX_CACHED_DATASETS = 12

DashboardFilterKey = tuple[
    tuple[str, ...],
    tuple[str, ...],
    tuple[str, ...],
    tuple[str, ...],
]


def remember_derived(
    mapping: dict[Any, Any],
    key: Any,
    value: Any,
    limit: int = MAX_CACHED_FILTERS,
) -> Any:
    """Store a derived dashboard result, evicting the oldest entry past ``limit``."""

    mapping[key] = value
    while len(mapping) > limit:
        mapping.pop(next(iter(mapping)))
    return value


@dataclass
class _PerformanceDashboardCache:
    bind: object
    dataset_signature: tuple[Any, ...]
    built_at: float
    dataset: dict[str, Any]
    resolved_records: list[tuple[PerformanceKinerjaRecord, str, str, str, str]]
    unit_options: list[str]
    unit_eselon_iii_options: list[str]
    unit_eselon_iv_options: list[str]
    eselon_options: list[str]
    units: list[dict[str, Any]]
    record_filter_options: dict[str, list[str]] = field(default_factory=dict)
    record_numeric_ranges: dict[str, tuple[float | None, float | None]] = field(
        default_factory=dict
    )
    record_metadata_built: bool = False
    filtered_overviews: OrderedDict[
        DashboardFilterKey,
        dict[str, Any],
    ] = field(default_factory=OrderedDict)
    filter_options: dict[DashboardFilterKey, dict[str, list[str]]] = field(
        default_factory=dict
    )
    overview_comparisons: dict[
        tuple[DashboardFilterKey, tuple[Any, ...] | None],
        dict[str, Any],
    ] = field(default_factory=dict)
    overview_sangat_istimewa: dict[
        tuple[DashboardFilterKey, tuple[Any, ...] | None],
        list[dict[str, Any]],
    ] = field(default_factory=dict)
    overview_npk_maksimal: dict[
        DashboardFilterKey,
        list[dict[str, Any]],
    ] = field(default_factory=dict)
    units_by_eselon: dict[tuple[str, ...], list[dict[str, Any]]] = field(
        default_factory=dict
    )
    units_with_comparisons: dict[
        tuple[tuple[str, ...], tuple[Any, ...] | None],
        list[dict[str, Any]],
    ] = field(default_factory=dict)
    analyses: dict[str, dict[str, Any]] = field(default_factory=dict)

_dashboard_cache: OrderedDict[
    tuple[object, int],
    _PerformanceDashboardCache,
] = OrderedDict()

_dashboard_cache_lock = RLock()

def invalidate_dashboard_cache() -> None:
    with _dashboard_cache_lock:
        _dashboard_cache.clear()


def invalidate_period_dashboard_cache(period: str) -> None:
    normalized = period.strip().upper()
    quarter = int(normalized[1]) if len(normalized) >= 2 and normalized[0] == "Q" else 0
    year = int(normalized[3:]) if len(normalized) >= 7 else 0
    related_periods = {normalized}
    if quarter in (1, 2, 3, 4) and year:
        previous = (
            f"Q4-{year - 1}"
            if quarter == 1
            else f"Q{quarter - 1}-{year}"
        )
        following = (
            f"Q1-{year + 1}"
            if quarter == 4
            else f"Q{quarter + 1}-{year}"
        )
        related_periods.update({previous, following})
    with _dashboard_cache_lock:
        stale_keys = [
            cache_key
            for cache_key, cache in _dashboard_cache.items()
            if str(cache.dataset.get("period", "")).upper() in related_periods
        ]
        for cache_key in stale_keys:
            _dashboard_cache.pop(cache_key, None)
