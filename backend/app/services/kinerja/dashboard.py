"""Dashboard for Kinerja performance workflows."""

from collections import defaultdict
from dataclasses import field
from decimal import ROUND_HALF_UP, Decimal
from time import monotonic
from typing import Any
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models.performance_kinerja import (
    PerformanceKinerjaRecord,
    PerformanceKinerjaDataset,
)
from .cache import (
    CACHE_TTL_SECONDS,
    DashboardFilterKey,
    MAX_CACHED_DATASETS,
    MAX_CACHED_DERIVED,
    MAX_CACHED_FILTERS,
    MAX_CACHED_UNIT_TREES,
    _PerformanceDashboardCache,
    _dashboard_cache,
    _dashboard_cache_lock,
    remember_derived,
)
from .common import (
    STATUS_LABELS,
    TWO_PLACES,
    UNIDENTIFIED,
    ZERO,
    _dataset_status,
    _format_decimal,
    _performance_datasets,
    _period_sort_key,
    _previous_period,
    _select_dataset,
    get_status,
)

MAX_NPK = Decimal("120")

# Quarter-to-quarter uploads can use either the long or the short Kanwil name
# (e.g. Q2 "Kanwil DJPb Prov. Sumatera Utara" vs Q3 "Kantor Wilayah Direktorat
# Jenderal Perbendaharaan Provinsi Sumatera Utara"). Comparisons must match on
# a canonical label, otherwise every renamed Kanwil shows an empty previous
# period.
KANWIL_LONG_PREFIX = "Kantor Wilayah Direktorat Jenderal Perbendaharaan Provinsi "
KANWIL_SHORT_PREFIX = "Kanwil DJPb Prov. "


def _canonical_unit_label(value: str | None) -> str:
    label = (value or "").strip()
    if label.startswith(KANWIL_LONG_PREFIX):
        return f"{KANWIL_SHORT_PREFIX}{label[len(KANWIL_LONG_PREFIX):].strip()}"
    return label


def _unit_match_key(value: str | None) -> str:
    return _canonical_unit_label(value).casefold()

def _status(nkp_akhir: Decimal | None) -> str:
    return get_status(nkp_akhir)

def _make_histogram(records: list[PerformanceKinerjaRecord]) -> list[dict[str, Any]]:
    minimum = Decimal("80")
    maximum = Decimal("120")
    width = Decimal("2")
    counts = [0] * 20
    for record in records:
        if record.npk is None or not minimum <= record.npk <= maximum:
            continue
        index = min(int((record.npk - minimum) // width), len(counts) - 1)
        counts[index] += 1
    return [
        {
            "start": int(minimum) + index * int(width),
            "end": int(minimum) + (index + 1) * int(width),
            "label": f"{int(minimum) + index * int(width)}–{int(minimum) + (index + 1) * int(width)}",
            "count": count,
        }
        for index, count in enumerate(counts)
    ]

def _make_correction_stats(records: list[PerformanceKinerjaRecord]) -> dict[str, Any]:
    corrections = [
        record.nilai_koreksi
        for record in records
        if record.nilai_koreksi is not None
    ]
    nonzero_corrections = [correction for correction in corrections if correction != ZERO]
    return {
        "count": len(nonzero_corrections),
        "positive_count": sum(1 for correction in nonzero_corrections if correction > ZERO),
        "negative_count": sum(1 for correction in nonzero_corrections if correction < ZERO),
        "average": (
            _format_decimal(sum(nonzero_corrections, ZERO) / len(nonzero_corrections))
            if nonzero_corrections
            else None
        ),
        "minimum": _format_decimal(min(corrections)) if corrections else None,
        "maximum": _format_decimal(max(corrections)) if corrections else None,
    }

def _make_group(label: str, records: list[PerformanceKinerjaRecord]) -> dict[str, Any]:
    npk_maksimal_count = sum(
        1 for record in records if record.npk == Decimal("120")
    )
    return {
        "label": label,
        "employee_count": len(records),
        "npk_maksimal_count": npk_maksimal_count,
        "npk_maksimal_percentage": _percentage(npk_maksimal_count, len(records)),
        "hukdis_count": sum(
            1 for record in records
            if record.nilai_hukuman_disiplin is not None and record.nilai_hukuman_disiplin != ZERO
        ),
        "dampak_pelanggaran_count": sum(
            1 for record in records
            if record.nilai_dampak_pelanggaran_disiplin is not None
            and record.nilai_dampak_pelanggaran_disiplin != ZERO
        ),
        "dampak_perilaku_count": sum(
            1 for record in records
            if record.nilai_dampak_perilaku is not None and record.nilai_dampak_perilaku != ZERO
        ),
        "correction": _make_correction_stats(records),
        "histogram": _make_histogram(records),
        "status_counts": {
            status: sum(1 for record in records if _status(record.nkp_akhir) == status)
            for status in STATUS_LABELS
        },
    }

def _percentage(count: int, total: int) -> float:
    if total == 0:
        return 0.0
    return _format_decimal(Decimal(count) * Decimal("100") / Decimal(total)) or 0.0

def _make_unit_metrics(
    label: str,
    records: list[PerformanceKinerjaRecord],
) -> dict[str, Any]:
    """Aggregate unit metrics in a single pass over ``records``.

    The previous implementation walked the record list ~30 times per unit,
    which dominated dashboard build time for the 2,500+ nodes of the unit
    tree.  Every metric below is still computed with the same Decimal
    formatting rules.
    """

    employee_count = len(records)
    unit_kerja_ids: list[int] = []
    nkp_awal_counts = {status: 0 for status in STATUS_LABELS}
    nkp_perhitungan_counts = {status: 0 for status in STATUS_LABELS}
    nkp_akhir_counts = {status: 0 for status in STATUS_LABELS}
    npk_total = nhk_total = nkp_awal_total = ZERO
    nko_total = nkp_perhitungan_total = nkp_akhir_total = ZERO
    npk_count = nhk_count = nkp_awal_count = nko_count = 0
    nkp_perhitungan_count = nkp_akhir_count = 0
    npk_maksimal_count = 0
    hukdis_count = dampak_pelanggaran_count = dampak_perilaku_count = 0
    correction_total = ZERO
    correction_nonzero_count = 0
    correction_positive_count = 0
    correction_negative_count = 0
    correction_minimum: Decimal | None = None
    correction_maximum: Decimal | None = None

    for record in records:
        if record.unit_kerja_id is not None:
            unit_kerja_ids.append(record.unit_kerja_id)

        if record.npk is not None:
            npk_total += record.npk
            npk_count += 1
            if record.npk == MAX_NPK:
                npk_maksimal_count += 1
        if record.nhk is not None:
            nhk_total += record.nhk
            nhk_count += 1
        if record.nkp_awal is not None:
            nkp_awal_total += record.nkp_awal
            nkp_awal_count += 1
        if record.nko is not None:
            nko_total += record.nko
            nko_count += 1
        if record.nkp_perhitungan is not None:
            nkp_perhitungan_total += record.nkp_perhitungan
            nkp_perhitungan_count += 1
        if record.nkp_akhir is not None:
            nkp_akhir_total += record.nkp_akhir
            nkp_akhir_count += 1

        nkp_awal_status = _status(record.nkp_awal)
        nkp_awal_counts[nkp_awal_status] += 1
        perhitungan_status = record.status_nkp_perhitungan
        if perhitungan_status in nkp_perhitungan_counts:
            nkp_perhitungan_counts[perhitungan_status] += 1
        nkp_akhir_status = _status(record.nkp_akhir)
        nkp_akhir_counts[nkp_akhir_status] += 1

        if record.nilai_hukuman_disiplin is not None and record.nilai_hukuman_disiplin != ZERO:
            hukdis_count += 1
        if (
            record.nilai_dampak_pelanggaran_disiplin is not None
            and record.nilai_dampak_pelanggaran_disiplin != ZERO
        ):
            dampak_pelanggaran_count += 1
        if (
            record.nilai_dampak_perilaku is not None
            and record.nilai_dampak_perilaku != ZERO
        ):
            dampak_perilaku_count += 1

        correction_value = record.nilai_koreksi
        if correction_value is not None:
            if correction_minimum is None or correction_value < correction_minimum:
                correction_minimum = correction_value
            if correction_maximum is None or correction_value > correction_maximum:
                correction_maximum = correction_value
            if correction_value != ZERO:
                correction_nonzero_count += 1
                correction_total += correction_value
                if correction_value > ZERO:
                    correction_positive_count += 1
                else:
                    correction_negative_count += 1

    def average(total: Decimal, count: int) -> float | None:
        return _format_decimal(total / count) if count else None

    nkp_perhitungan_sangat_istimewa_count = nkp_perhitungan_counts[
        "Sangat Istimewa"
    ]
    nkp_akhir_sangat_istimewa_count = nkp_akhir_counts["Sangat Istimewa"]
    return {
        "label": label,
        "unit_kerja_id": min(unit_kerja_ids) if unit_kerja_ids else None,
        "nkp_awal_status_counts": nkp_awal_counts,
        "nkp_perhitungan_status_counts": nkp_perhitungan_counts,
        "nkp_akhir_status_counts": nkp_akhir_counts,
        "employee_count": employee_count,
        "average_npk": average(npk_total, npk_count),
        "npk_maksimal_count": npk_maksimal_count,
        "npk_maksimal_percentage": _percentage(npk_maksimal_count, employee_count),
        "average_nhk": average(nhk_total, nhk_count),
        "average_nkp_awal": average(nkp_awal_total, nkp_awal_count),
        "average_nko": average(nko_total, nko_count),
        "average_nkp_perhitungan": average(
            nkp_perhitungan_total,
            nkp_perhitungan_count,
        ),
        "nkp_perhitungan_sangat_istimewa_count": (
            nkp_perhitungan_sangat_istimewa_count
        ),
        "nkp_perhitungan_sangat_istimewa_percentage": _percentage(
            nkp_perhitungan_sangat_istimewa_count,
            employee_count,
        ),
        "hukdis_count": hukdis_count,
        "dampak_pelanggaran_count": dampak_pelanggaran_count,
        "dampak_perilaku_count": dampak_perilaku_count,
        "correction": {
            "count": correction_nonzero_count,
            "positive_count": correction_positive_count,
            "negative_count": correction_negative_count,
            "average": average(correction_total, correction_nonzero_count),
            "minimum": _format_decimal(correction_minimum),
            "maximum": _format_decimal(correction_maximum),
        },
        "correction_percentage": _percentage(
            correction_nonzero_count,
            employee_count,
        ),
        "average_nkp_akhir": average(nkp_akhir_total, nkp_akhir_count),
        "nkp_akhir_sangat_istimewa_count": nkp_akhir_sangat_istimewa_count,
        "nkp_akhir_sangat_istimewa_percentage": _percentage(
            nkp_akhir_sangat_istimewa_count,
            employee_count,
        ),
        "status_gap_count": (
            nkp_akhir_sangat_istimewa_count
            - nkp_perhitungan_sangat_istimewa_count
        ),
        "comparison": {},
    }

def _unit_comparison_values(
    current: dict[str, Any],
    previous: dict[str, Any] | None,
) -> dict[str, dict[str, float | None]]:
    numeric_paths = [
        "employee_count",
        "average_npk",
        "npk_maksimal_count",
        "npk_maksimal_percentage",
        "average_nhk",
        "average_nkp_awal",
        "average_nko",
        "average_nkp_perhitungan",
        "nkp_perhitungan_sangat_istimewa_count",
        "nkp_perhitungan_sangat_istimewa_percentage",
        "hukdis_count",
        "dampak_pelanggaran_count",
        "dampak_perilaku_count",
        "correction.count",
        "correction_percentage",
        "correction.positive_count",
        "correction.negative_count",
        "correction.average",
        "correction.maximum",
        "correction.minimum",
        "average_nkp_akhir",
        "nkp_akhir_sangat_istimewa_count",
        "nkp_akhir_sangat_istimewa_percentage",
        "status_gap_count",
    ]
    count_paths = {
        "employee_count",
        "npk_maksimal_count",
        "nkp_perhitungan_sangat_istimewa_count",
        "hukdis_count",
        "dampak_pelanggaran_count",
        "dampak_perilaku_count",
        "correction.count",
        "correction.positive_count",
        "correction.negative_count",
        "nkp_akhir_sangat_istimewa_count",
        "status_gap_count",
    }
    numeric_paths.extend(
        f"{field}.{status}"
        for field in ("nkp_perhitungan_status_counts", "nkp_akhir_status_counts")
        for status in STATUS_LABELS
    )
    count_paths.update(
        f"{field}.{status}"
        for field in ("nkp_perhitungan_status_counts", "nkp_akhir_status_counts")
        for status in STATUS_LABELS
    )

    def metric_value(metrics: dict[str, Any] | None, path: str) -> float | None:
        value: Any = metrics
        for part in path.split("."):
            if not isinstance(value, dict):
                return None
            value = value.get(part)
        if value is None:
            return None
        return float(value)

    comparisons: dict[str, dict[str, float | None]] = {}
    for path in numeric_paths:
        current_value = metric_value(current, path)
        previous_value = metric_value(previous, path)
        if previous is None and path in count_paths:
            previous_value = 0.0
        if current_value is None or previous_value is None:
            delta = None
            percentage_change = None
        else:
            current_decimal = Decimal(str(current_value))
            previous_decimal = Decimal(str(previous_value))
            delta_decimal = current_decimal - previous_decimal
            delta = float(delta_decimal.quantize(TWO_PLACES, rounding=ROUND_HALF_UP))
            percentage_change = (
                float(
                    (delta_decimal / abs(previous_decimal) * Decimal("100")).quantize(
                        TWO_PLACES,
                        rounding=ROUND_HALF_UP,
                    )
                )
                if previous_decimal != ZERO
                else None
            )
        comparisons[path] = {
            "current": current_value,
            "previous": previous_value,
            "delta": delta,
            "percentage_change": percentage_change,
        }
    return comparisons

def _cached_overview_npk_maksimal(
    cache: _PerformanceDashboardCache,
    filter_key: DashboardFilterKey,
    filtered_records: list[PerformanceKinerjaRecord],
) -> list[dict[str, Any]]:
    with _dashboard_cache_lock:
        cached = cache.overview_npk_maksimal.get(filter_key)
        if cached is not None:
            return cached
    items = _overview_unit_npk_maksimal(filtered_records)
    with _dashboard_cache_lock:
        return remember_derived(
            cache.overview_npk_maksimal,
            filter_key,
            items,
            MAX_CACHED_DERIVED,
        )


def _units_with_comparisons(
    units: list[dict[str, Any]],
    previous_units: list[dict[str, Any]] | None,
) -> list[dict[str, Any]]:
    previous_by_label = {
        _unit_match_key(unit["label"]): unit
        for unit in previous_units or []
    }

    def add_comparison(
        unit: dict[str, Any],
        previous: dict[str, Any] | None,
    ) -> dict[str, Any]:
        previous_children = {
            _unit_match_key(child["label"]): child
            for child in (previous or {}).get("children", [])
        }
        return {
            **unit,
            "comparison": _unit_comparison_values(unit, previous),
            "children": [
                add_comparison(child, previous_children.get(_unit_match_key(child["label"])))
                for child in unit.get("children", [])
            ],
        }

    return [
        add_comparison(unit, previous_by_label.get(_unit_match_key(unit["label"])))
        for unit in units
    ]

def _dashboard_dataset_signature(dataset: PerformanceKinerjaDataset) -> tuple[Any, ...]:
    return (
        dataset.id,
        dataset.period,
        dataset.row_count,
        dataset.uploaded_at,
        dataset.revision,
    )

def _unit_order_key(
    label: str,
    records: list[PerformanceKinerjaRecord],
) -> tuple[bool, int, str]:
    unit_kerja_ids = [
        record.unit_kerja_id
        for record in records
        if record.unit_kerja_id is not None
    ]
    return (
        not unit_kerja_ids,
        min(unit_kerja_ids) if unit_kerja_ids else 0,
        label.casefold(),
    )

def _units_for_eselon(
    cache: _PerformanceDashboardCache,
    eselon: str | list[str] | tuple[str, ...] | None,
) -> list[dict[str, Any]]:
    selected_eselons = set(_dashboard_filter_values(eselon))
    if not selected_eselons:
        return cache.units

    grouped_units: dict[str, list[PerformanceKinerjaRecord]] = defaultdict(list)
    grouped_unit_iii: dict[str, dict[str, list[PerformanceKinerjaRecord]]] = defaultdict(
        lambda: defaultdict(list)
    )
    grouped_unit_iv: dict[
        str,
        dict[str, dict[str, list[PerformanceKinerjaRecord]]],
    ] = defaultdict(lambda: defaultdict(lambda: defaultdict(list)))
    for record, unit, record_eselon, unit_iii, unit_iv in cache.resolved_records:
        if record_eselon not in selected_eselons:
            continue
        grouped_units[unit].append(record)
        grouped_unit_iii[unit][unit_iii].append(record)
        grouped_unit_iv[unit][unit_iii][unit_iv].append(record)

    return [
        {
            **_make_unit_metrics(unit, grouped_units[unit]),
            "children": [
                {
                    **_make_unit_metrics(child, grouped_unit_iii[unit][child]),
                    "children": [
                        _make_unit_metrics(
                            grandchild,
                            grouped_unit_iv[unit][child][grandchild],
                        )
                        for grandchild in sorted(
                            grouped_unit_iv[unit][child],
                            key=lambda label: _unit_order_key(
                                label,
                                grouped_unit_iv[unit][child][label],
                            ),
                        )
                    ],
                }
                for child in sorted(
                    grouped_unit_iii[unit],
                    key=lambda label: _unit_order_key(
                        label,
                        grouped_unit_iii[unit][label],
                    ),
                )
            ],
        }
        for unit in sorted(
            grouped_units,
            key=lambda label: _unit_order_key(label, grouped_units[label]),
        )
    ]

def _build_dashboard_cache(
    db: Session,
    dataset: PerformanceKinerjaDataset,
) -> _PerformanceDashboardCache:
    records = db.scalars(
        select(PerformanceKinerjaRecord)
        .where(PerformanceKinerjaRecord.dataset_id == dataset.id)
        .order_by(PerformanceKinerjaRecord.nama, PerformanceKinerjaRecord.nip)
    ).all()
    resolved_records: list[tuple[PerformanceKinerjaRecord, str, str, str, str]] = []
    for record in records:
        unit = (record.unit_eselon_ii or "").strip() or UNIDENTIFIED
        eselon = (record.eselon or "").strip() or UNIDENTIFIED
        unit_eselon_iii = (record.unit_eselon_iii or "").strip() or UNIDENTIFIED
        unit_eselon_iv = (record.unit_eselon_iv or "").strip() or UNIDENTIFIED
        resolved_records.append((record, unit, eselon, unit_eselon_iii, unit_eselon_iv))

    grouped_units: dict[str, list[PerformanceKinerjaRecord]] = defaultdict(list)
    grouped_unit_iii: dict[str, dict[str, list[PerformanceKinerjaRecord]]] = defaultdict(
        lambda: defaultdict(list)
    )
    grouped_unit_iv: dict[
        str,
        dict[str, dict[str, list[PerformanceKinerjaRecord]]],
    ] = defaultdict(lambda: defaultdict(lambda: defaultdict(list)))
    for record, unit, _, unit_eselon_iii, unit_eselon_iv in resolved_records:
        grouped_units[unit].append(record)
        grouped_unit_iii[unit][unit_eselon_iii].append(record)
        grouped_unit_iv[unit][unit_eselon_iii][unit_eselon_iv].append(record)

    cache = _PerformanceDashboardCache(
        bind=db.get_bind(),
        dataset_signature=_dashboard_dataset_signature(dataset),
        built_at=monotonic(),
        dataset=_dataset_status(dataset),
        resolved_records=resolved_records,
        unit_options=sorted(
            {unit for _, unit, _, _, _ in resolved_records},
            key=str.casefold,
        ),
        unit_eselon_iii_options=sorted(
            {unit for _, _, _, unit, _ in resolved_records},
            key=str.casefold,
        ),
        unit_eselon_iv_options=sorted(
            {unit for _, _, _, _, unit in resolved_records},
            key=str.casefold,
        ),
        eselon_options=sorted(
            {eselon for _, _, eselon, _, _ in resolved_records},
            key=str.casefold,
        ),
        units=[
            {
                **_make_unit_metrics(unit, grouped_units[unit]),
                "children": [
                    {
                        **_make_unit_metrics(child, grouped_unit_iii[unit][child]),
                        "children": [
                            _make_unit_metrics(
                                grandchild,
                                grouped_unit_iv[unit][child][grandchild],
                            )
                            for grandchild in sorted(
                                grouped_unit_iv[unit][child],
                                key=lambda label: _unit_order_key(
                                    label,
                                    grouped_unit_iv[unit][child][label],
                                ),
                            )
                        ],
                    }
                    for child in sorted(
                        grouped_unit_iii[unit],
                        key=lambda label: _unit_order_key(
                            label,
                            grouped_unit_iii[unit][label],
                        ),
                    )
                ],
            }
            for unit in sorted(
                grouped_units,
                key=lambda label: _unit_order_key(label, grouped_units[label]),
            )
        ],
    )
    return cache

def _get_dashboard_cache(
    db: Session,
    dataset: PerformanceKinerjaDataset,
) -> _PerformanceDashboardCache:
    bind = db.get_bind()
    signature = _dashboard_dataset_signature(dataset)
    cache_key = (bind, dataset.id)
    with _dashboard_cache_lock:
        cache = _dashboard_cache.get(cache_key)
        if (
            cache is not None
            and cache.dataset_signature == signature
            and monotonic() - cache.built_at < CACHE_TTL_SECONDS
        ):
            _dashboard_cache.move_to_end(cache_key)
            return cache
        cache = _build_dashboard_cache(db, dataset)
        _dashboard_cache[cache_key] = cache
        _dashboard_cache.move_to_end(cache_key)
        while len(_dashboard_cache) > MAX_CACHED_DATASETS:
            _dashboard_cache.popitem(last=False)
        return cache

def _dashboard_filtered_records(
    cache: _PerformanceDashboardCache,
    unit_eselon_ii: tuple[str, ...],
    unit_eselon_iii: tuple[str, ...],
    unit_eselon_iv: tuple[str, ...],
    eselons: tuple[str, ...],
) -> list[PerformanceKinerjaRecord]:
    return [
        record
        for record, unit, eselon, unit_iii, unit_iv in cache.resolved_records
        if (not unit_eselon_ii or unit in unit_eselon_ii)
        and (not unit_eselon_iii or unit_iii in unit_eselon_iii)
        and (not unit_eselon_iv or unit_iv in unit_eselon_iv)
        and (not eselons or eselon in eselons)
    ]

def _dashboard_filter_options(
    cache: _PerformanceDashboardCache,
    unit_eselon_ii: tuple[str, ...],
    unit_eselon_iii: tuple[str, ...],
    unit_eselon_iv: tuple[str, ...],
    eselons: tuple[str, ...],
) -> dict[str, list[str]]:
    selected_filters: dict[str, tuple[str, ...]] = {
        "unit_eselon_ii": unit_eselon_ii,
        "unit_eselon_iii": unit_eselon_iii,
        "unit_eselon_iv": unit_eselon_iv,
        "eselon": eselons,
    }
    option_values = {field: set() for field in selected_filters}
    for _, unit, eselon, unit_iii, unit_iv in cache.resolved_records:
        values = {
            "unit_eselon_ii": unit,
            "unit_eselon_iii": unit_iii,
            "unit_eselon_iv": unit_iv,
            "eselon": eselon,
        }
        for field in selected_filters:
            if any(
                selected_value
                and field != other_field
                and values[other_field] not in selected_value
                for other_field, selected_value in selected_filters.items()
            ):
                continue
            option_values[field].add(values[field])

    return {
        field: sorted(values, key=str.casefold)
        for field, values in option_values.items()
    }

def _cached_filtered_overview(
    cache: _PerformanceDashboardCache,
    filter_key: DashboardFilterKey,
    records: list[PerformanceKinerjaRecord],
) -> dict[str, Any]:
    with _dashboard_cache_lock:
        overview = cache.filtered_overviews.get(filter_key)
        if overview is not None:
            cache.filtered_overviews.move_to_end(filter_key)
            return overview

        overview = _make_group("Semua Pegawai", records)
        cache.filtered_overviews[filter_key] = overview
        if len(cache.filtered_overviews) > MAX_CACHED_FILTERS:
            cache.filtered_overviews.popitem(last=False)
        return overview

def _dashboard_filter_values(
    values: str | list[str] | tuple[str, ...] | None,
) -> tuple[str, ...]:
    candidates = [values] if isinstance(values, str) else values or []
    return tuple(
        sorted(
            {value.strip() for value in candidates if value.strip()},
            key=str.casefold,
        )
    )


def _overview_unit_sangat_istimewa(
    filtered_records: list[PerformanceKinerjaRecord],
    previous_records: list[PerformanceKinerjaRecord] | None = None,
) -> list[dict[str, Any]]:
    grouped: dict[str, list[PerformanceKinerjaRecord]] = defaultdict(list)
    for record in filtered_records:
        unit = (record.unit_eselon_ii or "").strip() or UNIDENTIFIED
        grouped[unit].append(record)

    previous_grouped: dict[str, list[PerformanceKinerjaRecord]] = defaultdict(list)
    if previous_records is not None:
        for record in previous_records:
            unit = (record.unit_eselon_ii or "").strip() or UNIDENTIFIED
            previous_grouped[unit].append(record)

    items: list[dict[str, Any]] = []
    for unit, unit_records in grouped.items():
        employee_count = len(unit_records)
        sangat_istimewa_count = sum(
            1 for record in unit_records if _status(record.nkp_akhir) == "Sangat Istimewa"
        )
        nkp_perhitungan_count = sum(
            1 for record in unit_records
            if record.status_nkp_perhitungan == "Sangat Istimewa"
        )
        item: dict[str, Any] = {
            "label": unit,
            "employee_count": employee_count,
            "sangat_istimewa_count": sangat_istimewa_count,
            "sangat_istimewa_percentage": _percentage(sangat_istimewa_count, employee_count),
            "nkp_perhitungan_sangat_istimewa_count": nkp_perhitungan_count,
            "nkp_perhitungan_sangat_istimewa_percentage": _percentage(
                nkp_perhitungan_count,
                employee_count,
            ),
            "previous_employee_count": None,
            "previous_sangat_istimewa_count": None,
            "previous_sangat_istimewa_percentage": None,
        }
        if previous_records is not None:
            prev_unit_records = previous_grouped.get(unit, [])
            prev_total = len(prev_unit_records)
            prev_count = sum(
                1 for record in prev_unit_records if _status(record.nkp_akhir) == "Sangat Istimewa"
            )
            item["previous_employee_count"] = prev_total
            item["previous_sangat_istimewa_count"] = prev_count
            item["previous_sangat_istimewa_percentage"] = _percentage(prev_count, prev_total)
        items.append(item)

    items.sort(
        key=lambda item: (
            -item["sangat_istimewa_percentage"],
            -item["sangat_istimewa_count"],
            -item["employee_count"],
            item["label"].casefold(),
        )
    )
    return items


def _overview_unit_npk_maksimal(
    records: list[PerformanceKinerjaRecord],
) -> list[dict[str, Any]]:
    """Per Eselon II unit share of employees whose NPK is exactly 120."""

    grouped: dict[str, list[int]] = defaultdict(lambda: [0, 0])
    for record in records:
        unit = (record.unit_eselon_ii or "").strip() or UNIDENTIFIED
        counts = grouped[unit]
        counts[0] += 1
        if record.npk is not None and record.npk == MAX_NPK:
            counts[1] += 1

    items = [
        {
            "label": unit,
            "employee_count": employee_count,
            "npk_maksimal_count": npk_maksimal_count,
            "npk_maksimal_percentage": _percentage(
                npk_maksimal_count,
                employee_count,
            ),
        }
        for unit, (employee_count, npk_maksimal_count) in grouped.items()
    ]
    items.sort(
        key=lambda item: (
            -item["npk_maksimal_percentage"],
            -item["npk_maksimal_count"],
            item["label"].casefold(),
        )
    )
    return items


def _cached_filter_options(
    cache: _PerformanceDashboardCache,
    filter_key: DashboardFilterKey,
    unit_eselon_ii: tuple[str, ...],
    unit_eselon_iii: tuple[str, ...],
    unit_eselon_iv: tuple[str, ...],
    eselons: tuple[str, ...],
) -> dict[str, list[str]]:
    with _dashboard_cache_lock:
        cached = cache.filter_options.get(filter_key)
        if cached is not None:
            return cached
    options = _dashboard_filter_options(
        cache,
        unit_eselon_ii,
        unit_eselon_iii,
        unit_eselon_iv,
        eselons,
    )
    with _dashboard_cache_lock:
        return remember_derived(
            cache.filter_options,
            filter_key,
            options,
            MAX_CACHED_DERIVED,
        )


def _previous_cache_signature(
    previous_cache: _PerformanceDashboardCache | None,
) -> tuple[Any, ...] | None:
    return previous_cache.dataset_signature if previous_cache is not None else None


def _cached_overview_comparison(
    cache: _PerformanceDashboardCache,
    previous_cache: _PerformanceDashboardCache,
    filter_key: DashboardFilterKey,
    filtered_records: list[PerformanceKinerjaRecord],
    previous_records: list[PerformanceKinerjaRecord],
) -> dict[str, Any]:
    comparison_key = (filter_key, _previous_cache_signature(previous_cache))
    with _dashboard_cache_lock:
        cached = cache.overview_comparisons.get(comparison_key)
        if cached is not None:
            return cached
    comparison = _unit_comparison_values(
        _make_unit_metrics("Overview", filtered_records),
        _make_unit_metrics("Overview", previous_records),
    )
    with _dashboard_cache_lock:
        return remember_derived(
            cache.overview_comparisons,
            comparison_key,
            comparison,
            MAX_CACHED_DERIVED,
        )


def _cached_overview_sangat_istimewa(
    cache: _PerformanceDashboardCache,
    previous_cache: _PerformanceDashboardCache | None,
    filter_key: DashboardFilterKey,
    filtered_records: list[PerformanceKinerjaRecord],
    previous_records: list[PerformanceKinerjaRecord] | None,
) -> list[dict[str, Any]]:
    cache_key = (filter_key, _previous_cache_signature(previous_cache))
    with _dashboard_cache_lock:
        cached = cache.overview_sangat_istimewa.get(cache_key)
        if cached is not None:
            return cached
    items = _overview_unit_sangat_istimewa(filtered_records, previous_records)
    with _dashboard_cache_lock:
        return remember_derived(
            cache.overview_sangat_istimewa,
            cache_key,
            items,
            MAX_CACHED_DERIVED,
        )


def _cached_units_for_eselon(
    cache: _PerformanceDashboardCache,
    eselons: str | list[str] | tuple[str, ...] | None,
) -> list[dict[str, Any]]:
    selected_eselons = _dashboard_filter_values(eselons)
    if not selected_eselons:
        return cache.units
    with _dashboard_cache_lock:
        cached = cache.units_by_eselon.get(selected_eselons)
        if cached is not None:
            return cached
    units = _units_for_eselon(cache, selected_eselons)
    with _dashboard_cache_lock:
        return remember_derived(
            cache.units_by_eselon,
            selected_eselons,
            units,
            MAX_CACHED_UNIT_TREES,
        )


def _cached_units_with_comparisons(
    cache: _PerformanceDashboardCache,
    previous_cache: _PerformanceDashboardCache | None,
    eselons: str | list[str] | tuple[str, ...] | None,
) -> list[dict[str, Any]]:
    selected_eselons = _dashboard_filter_values(eselons)
    cache_key = (selected_eselons, _previous_cache_signature(previous_cache))
    with _dashboard_cache_lock:
        cached = cache.units_with_comparisons.get(cache_key)
        if cached is not None:
            return cached
    units = _units_with_comparisons(
        _cached_units_for_eselon(cache, selected_eselons),
        (
            _cached_units_for_eselon(previous_cache, selected_eselons)
            if previous_cache is not None
            else None
        ),
    )
    with _dashboard_cache_lock:
        return remember_derived(
            cache.units_with_comparisons,
            cache_key,
            units,
            MAX_CACHED_UNIT_TREES,
        )


def _unit_filter_values(value: str | None) -> str | None:
    if value is None:
        return None
    normalized = value.strip()
    return normalized or None


def _unit_comparison_records(
    cache: _PerformanceDashboardCache,
    unit_eselon_ii: str | None,
    unit_eselon_iii: str | None,
    unit_eselon_iv: str | None,
    eselons: tuple[str, ...],
) -> list[PerformanceKinerjaRecord]:
    ii_key = _unit_match_key(unit_eselon_ii) if unit_eselon_ii else None
    iii_key = _unit_match_key(unit_eselon_iii) if unit_eselon_iii else None
    iv_key = _unit_match_key(unit_eselon_iv) if unit_eselon_iv else None
    return [
        record
        for record, unit, eselon, unit_iii, unit_iv in cache.resolved_records
        if (ii_key is None or _unit_match_key(unit) == ii_key)
        and (iii_key is None or _unit_match_key(unit_iii) == iii_key)
        and (iv_key is None or _unit_match_key(unit_iv) == iv_key)
        and (not eselons or eselon in eselons)
    ]


def get_unit_comparison(
    db: Session,
    period: str | None = None,
    *,
    unit_eselon_ii: str | None = None,
    unit_eselon_iii: str | None = None,
    unit_eselon_iv: str | None = None,
    eselon: str | list[str] | None = None,
) -> dict[str, Any]:
    """Return the previous-quarter comparison for a single unit node.

    The comparison follows the dashboard's active Eselon filter so the dialog
    matches the unit table row; with no filter it reflects the unit's overall
    totals.  It is computed on demand from the cached dataset, so opening the
    dialog stays cheap even for the 2,500+ node unit tree.
    """

    normalized_ii = _unit_filter_values(unit_eselon_ii)
    normalized_iii = _unit_filter_values(unit_eselon_iii)
    normalized_iv = _unit_filter_values(unit_eselon_iv)
    if normalized_ii is None and normalized_iii is None and normalized_iv is None:
        raise ValueError("A unit level must be provided for the comparison.")

    datasets = sorted(
        _performance_datasets(db),
        key=lambda item: _period_sort_key(item.period),
    )
    dataset = _select_dataset(datasets, period)
    if dataset is None:
        raise ValueError("No performance dataset is available for the comparison.")

    label = " · ".join(
        value
        for value in (normalized_ii, normalized_iii, normalized_iv)
        if value is not None
    )
    selected_eselons = _dashboard_filter_values(eselon)
    cache = _get_dashboard_cache(db, dataset)
    current_records = _unit_comparison_records(
        cache,
        normalized_ii,
        normalized_iii,
        normalized_iv,
        selected_eselons,
    )
    if not current_records:
        raise ValueError(f"No records were found for unit '{label}'.")

    previous_period = _previous_period(dataset.period)
    previous_dataset = next(
        (item for item in datasets if item.period == previous_period),
        None,
    )
    if previous_dataset is None:
        return {
            "label": label,
            "period": dataset.period,
            "previous_period": None,
            "comparison": {},
        }

    previous_cache = _get_dashboard_cache(db, previous_dataset)
    previous_records = _unit_comparison_records(
        previous_cache,
        normalized_ii,
        normalized_iii,
        normalized_iv,
        selected_eselons,
    )
    return {
        "label": label,
        "period": dataset.period,
        "previous_period": previous_period,
        "comparison": _unit_comparison_values(
            _make_unit_metrics(label, current_records),
            _make_unit_metrics(label, previous_records),
        ),
    }


def get_dashboard(
    db: Session,
    unit_eselon_ii: str | list[str] | None,
    eselons: str | list[str],
    period: str | None = None,
    unit_eselon_iii: str | list[str] | None = None,
    unit_eselon_iv: str | list[str] | None = None,
    unit_eselon: str | list[str] | None = None,
    include_unit_comparisons: bool = False,
) -> dict[str, Any]:
    datasets = sorted(
        _performance_datasets(db),
        key=lambda item: _period_sort_key(item.period),
    )
    dataset = _select_dataset(datasets, period)
    available_periods = [
        {"period": item.period, "row_count": item.row_count}
        for item in datasets
    ]
    if dataset is None:
        return {
            "dataset": None,
            "previous_period": None,
            "available_periods": available_periods,
            "total_employees": 0,
            "unit_eselon_ii_options": [],
            "unit_eselon_iii_options": [],
            "unit_eselon_iv_options": [],
            "eselon_options": [],
            "unit_eselon_options": [],
            "overview": _make_group("Semua Pegawai", []),
            "overview_previous": None,
            "overview_comparison": {},
            "overview_unit_sangat_istimewa": [],
            "overview_unit_npk_maksimal": [],
            "units": [],
        }

    cache = _get_dashboard_cache(db, dataset)
    previous_period = _previous_period(dataset.period)
    previous_dataset = next(
        (item for item in datasets if item.period == previous_period),
        None,
    )
    previous_cache = (
        _get_dashboard_cache(db, previous_dataset)
        if previous_dataset is not None
        else None
    )
    selected_unit_eselon_ii = _dashboard_filter_values(unit_eselon_ii)
    selected_unit_eselon_iii = _dashboard_filter_values(unit_eselon_iii)
    selected_unit_eselon_iv = _dashboard_filter_values(unit_eselon_iv)
    selected_eselons = _dashboard_filter_values(eselons)
    filter_key = (
        selected_unit_eselon_ii,
        selected_unit_eselon_iii,
        selected_unit_eselon_iv,
        selected_eselons,
    )
    filter_options = _cached_filter_options(
        cache,
        filter_key,
        selected_unit_eselon_ii,
        selected_unit_eselon_iii,
        selected_unit_eselon_iv,
        selected_eselons,
    )
    filtered_records = _dashboard_filtered_records(
        cache,
        selected_unit_eselon_ii,
        selected_unit_eselon_iii,
        selected_unit_eselon_iv,
        selected_eselons,
    )
    overview = _cached_filtered_overview(cache, filter_key, filtered_records)
    overview_previous = None
    overview_comparison = {}
    previous_records: list[PerformanceKinerjaRecord] | None = None
    if previous_cache is not None:
        previous_records = _dashboard_filtered_records(
            previous_cache,
            selected_unit_eselon_ii,
            selected_unit_eselon_iii,
            selected_unit_eselon_iv,
            selected_eselons,
        )
        overview_previous = _cached_filtered_overview(
            previous_cache,
            filter_key,
            previous_records,
        )
        overview_comparison = _cached_overview_comparison(
            cache,
            previous_cache,
            filter_key,
            filtered_records,
            previous_records,
        )

    return {
        "dataset": cache.dataset,
        "previous_period": (
            previous_dataset.period if previous_dataset is not None else None
        ),
        "available_periods": available_periods,
        "total_employees": len(cache.resolved_records),
        "unit_eselon_ii_options": filter_options["unit_eselon_ii"],
        "unit_eselon_iii_options": filter_options["unit_eselon_iii"],
        "unit_eselon_iv_options": filter_options["unit_eselon_iv"],
        "eselon_options": filter_options["eselon"],
        "unit_eselon_options": cache.eselon_options,
        "overview": overview,
        "overview_previous": overview_previous,
        "overview_comparison": overview_comparison,
        "overview_unit_sangat_istimewa": _cached_overview_sangat_istimewa(
            cache,
            previous_cache,
            filter_key,
            filtered_records,
            previous_records,
        ),
        "overview_unit_npk_maksimal": _cached_overview_npk_maksimal(
            cache,
            filter_key,
            filtered_records,
        ),
        "units": (
            _cached_units_with_comparisons(cache, previous_cache, unit_eselon)
            if include_unit_comparisons and previous_cache is not None
            else _cached_units_for_eselon(cache, unit_eselon)
        ),
    }
