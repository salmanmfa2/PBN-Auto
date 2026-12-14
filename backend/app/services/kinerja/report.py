"""Executive 16:9 slide report aggregation service for Analisis Kinerja."""

from collections import defaultdict
from datetime import datetime, timedelta, timezone
from decimal import ROUND_HALF_UP, Decimal
from typing import Any

from sqlalchemy.orm import Session

from app.models.performance_kinerja import PerformanceKinerjaRecord

from .common import (
    STATUS_LABELS,
    TWO_PLACES,
    UNIDENTIFIED,
    ZERO,
    _format_decimal,
    _performance_datasets,
    _period_sort_key,
    _previous_period,
    _select_dataset,
)
from .dashboard import (
    _dashboard_filter_values,
    _dashboard_filtered_records,
    _get_dashboard_cache,
    _make_unit_metrics,
    _overview_unit_npk_maksimal,
    _overview_unit_sangat_istimewa,
    _percentage,
    _status,
    _unit_comparison_values,
)

WIB_TIMEZONE = timezone(timedelta(hours=7))
INDONESIAN_MONTHS = (
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agu",
    "Sep",
    "Okt",
    "Nov",
    "Des",
)
CORE_STATUS_LABELS = (
    "Sangat Istimewa",
    "Istimewa",
    "Tinggi",
    "Sedang",
    "Rendah",
)
ESELON_ORDER = {
    "eselon ii": 0,
    "eselon iii": 1,
    "eselon iv": 2,
    "fungsional": 3,
    "pelaksana": 4,
}
KPI_COMPARISON_KEYS = (
    "employee_count",
    "average_npk",
    "average_nkp_awal",
    "average_nkp_perhitungan",
    "average_nkp_akhir",
)


def _format_wib_timestamp(now: datetime | None = None) -> str:
    current = (now or datetime.now(WIB_TIMEZONE)).astimezone(WIB_TIMEZONE)
    month_label = INDONESIAN_MONTHS[current.month - 1]
    return f"{current.day:02d} {month_label} {current.year} {current:%H:%M} WIB"


def _eselon_sort_key(eselon: str) -> tuple[int, str]:
    normalized = eselon.strip().casefold()
    if normalized == UNIDENTIFIED.casefold():
        return (99, normalized)
    return (ESELON_ORDER.get(normalized, 50), normalized)


def _build_status_rows(
    current_metrics: dict[str, Any],
    previous_metrics: dict[str, Any] | None,
) -> list[dict[str, Any]]:
    current_total = current_metrics["employee_count"]
    previous_total = previous_metrics["employee_count"] if previous_metrics else 0
    rows: list[dict[str, Any]] = []

    for status in STATUS_LABELS:
        before_count = int(current_metrics["nkp_perhitungan_status_counts"].get(status, 0))
        current_count = int(current_metrics["nkp_akhir_status_counts"].get(status, 0))
        prev_count = (
            int(previous_metrics["nkp_akhir_status_counts"].get(status, 0))
            if previous_metrics is not None
            else None
        )
        if status not in CORE_STATUS_LABELS and before_count == 0 and current_count == 0 and not prev_count:
            continue

        before_pct = _percentage(before_count, current_total)
        current_pct = _percentage(current_count, current_total)
        prev_pct = _percentage(prev_count, previous_total) if prev_count is not None else None
        delta_pp = (
            float(
                (Decimal(str(current_pct)) - Decimal(str(prev_pct))).quantize(
                    TWO_PLACES,
                    rounding=ROUND_HALF_UP,
                )
            )
            if prev_pct is not None
            else None
        )
        rows.append(
            {
                "status": status,
                "previous_count": prev_count,
                "previous_percentage": prev_pct,
                "before_correction_count": before_count,
                "before_correction_percentage": before_pct,
                "current_count": current_count,
                "current_percentage": current_pct,
                "delta_vs_previous_pp": delta_pp,
            }
        )
    return rows


def _build_top_corrected_units(
    resolved_unit_by_record_id: dict[int, str],
    records: list[PerformanceKinerjaRecord],
) -> list[dict[str, Any]]:
    grouped: dict[str, list[int]] = defaultdict(lambda: [0, 0])
    for record in records:
        unit = resolved_unit_by_record_id.get(id(record), UNIDENTIFIED)
        counts = grouped[unit]
        counts[0] += 1
        if record.nilai_koreksi is not None and record.nilai_koreksi != ZERO:
            counts[1] += 1

    ranked = [
        {
            "label": unit,
            "employee_count": employee_count,
            "correction_count": correction_count,
            "correction_percentage": _percentage(correction_count, employee_count),
        }
        for unit, (employee_count, correction_count) in grouped.items()
        if correction_count > 0
    ]
    ranked.sort(
        key=lambda item: (
            -item["correction_percentage"],
            -item["correction_count"],
            item["label"].casefold(),
        )
    )
    return ranked[:3]


def _build_eselon_summary(
    resolved_eselon_by_record_id: dict[int, str],
    records: list[PerformanceKinerjaRecord],
) -> list[dict[str, Any]]:
    grouped: dict[str, list[PerformanceKinerjaRecord]] = defaultdict(list)
    for record in records:
        eselon = resolved_eselon_by_record_id.get(id(record), UNIDENTIFIED)
        grouped[eselon].append(record)

    items: list[dict[str, Any]] = []
    for eselon in sorted(grouped, key=_eselon_sort_key):
        group_records = grouped[eselon]
        employee_count = len(group_records)
        nkp_akhir_values = [
            record.nkp_akhir for record in group_records if record.nkp_akhir is not None
        ]
        sangat_istimewa_count = sum(
            1 for record in group_records if _status(record.nkp_akhir) == "Sangat Istimewa"
        )
        avg_nkp_akhir = (
            _format_decimal(sum(nkp_akhir_values, ZERO) / len(nkp_akhir_values))
            if nkp_akhir_values
            else None
        )
        items.append(
            {
                "eselon": eselon,
                "employee_count": employee_count,
                "average_nkp_akhir": avg_nkp_akhir,
                "sangat_istimewa_count": sangat_istimewa_count,
                "sangat_istimewa_percentage": _percentage(sangat_istimewa_count, employee_count),
            }
        )
    return items


def get_report_summary(
    db: Session,
    unit_eselon_ii: str | list[str] | None = None,
    eselons: str | list[str] | None = None,
    period: str | None = None,
    *,
    unit_eselon_iii: str | list[str] | None = None,
    unit_eselon_iv: str | list[str] | None = None,
    generated_by: str = "Guest",
) -> dict[str, Any]:
    """Build the director-level 16:9 executive report summary matching active filters."""

    datasets = sorted(
        _performance_datasets(db),
        key=lambda item: _period_sort_key(item.period),
    )
    dataset = _select_dataset(datasets, period)
    if dataset is None:
        raise ValueError("No performance dataset is available for the report.")

    quarter, year = (
        dataset.period.split("-", 1)
        if "-" in dataset.period
        else (dataset.period, "")
    )

    selected_unit_eselon_ii = _dashboard_filter_values(unit_eselon_ii)
    selected_unit_eselon_iii = _dashboard_filter_values(unit_eselon_iii)
    selected_unit_eselon_iv = _dashboard_filter_values(unit_eselon_iv)
    selected_eselons = _dashboard_filter_values(eselons)

    cache = _get_dashboard_cache(db, dataset)
    filtered_records = _dashboard_filtered_records(
        cache,
        selected_unit_eselon_ii,
        selected_unit_eselon_iii,
        selected_unit_eselon_iv,
        selected_eselons,
    )

    previous_period = _previous_period(dataset.period)
    previous_dataset = next(
        (item for item in datasets if item.period == previous_period),
        None,
    )
    previous_records: list[PerformanceKinerjaRecord] | None = None
    previous_metrics: dict[str, Any] | None = None
    if previous_dataset is not None:
        previous_cache = _get_dashboard_cache(db, previous_dataset)
        previous_records = _dashboard_filtered_records(
            previous_cache,
            selected_unit_eselon_ii,
            selected_unit_eselon_iii,
            selected_unit_eselon_iv,
            selected_eselons,
        )
        previous_metrics = _make_unit_metrics("DJPb", previous_records)

    current_metrics = _make_unit_metrics("DJPb", filtered_records)
    raw_comparisons = _unit_comparison_values(current_metrics, previous_metrics)
    kpi_comparison = {
        key: raw_comparisons[key]
        for key in KPI_COMPARISON_KEYS
        if key in raw_comparisons
    }

    upgraded_count = sum(
        1
        for record in filtered_records
        if record.status_nkp_perhitungan != "Sangat Istimewa"
        and _status(record.nkp_akhir) == "Sangat Istimewa"
    )
    downgraded_count = sum(
        1
        for record in filtered_records
        if record.status_nkp_perhitungan == "Sangat Istimewa"
        and _status(record.nkp_akhir) != "Sangat Istimewa"
    )

    resolved_unit_by_id = {
        id(record): unit
        for record, unit, _, _, _ in cache.resolved_records
    }
    resolved_eselon_by_id = {
        id(record): eselon
        for record, _, eselon, _, _ in cache.resolved_records
    }

    npk_maksimal_nonzero = [
        item
        for item in _overview_unit_npk_maksimal(filtered_records)
        if item["npk_maksimal_percentage"] > 0
    ]
    npk_maksimal_top5 = sorted(
        npk_maksimal_nonzero,
        key=lambda item: (
            -item["npk_maksimal_percentage"],
            -item["npk_maksimal_count"],
            item["label"].casefold(),
        ),
    )[:5]
    npk_maksimal_lowest5 = sorted(
        npk_maksimal_nonzero,
        key=lambda item: (
            item["npk_maksimal_percentage"],
            item["npk_maksimal_count"],
            item["label"].casefold(),
        ),
    )[:5]

    if not selected_unit_eselon_ii:
        unit_label = "DJPb"
    elif len(selected_unit_eselon_ii) == 1:
        unit_label = selected_unit_eselon_ii[0]
    else:
        unit_label = "Custom"

    if not selected_eselons:
        eselon_label = "All"
    elif len(selected_eselons) <= 3:
        eselon_label = ", ".join(selected_eselons)
    else:
        eselon_label = "Custom"

    correction_count = int(current_metrics["correction"]["count"])
    employee_count = int(current_metrics["employee_count"])

    return {
        "period": dataset.period,
        "quarter": quarter,
        "year": year,
        "previous_period": previous_dataset.period if previous_dataset is not None else None,
        "unit_eselon_ii_filter": list(selected_unit_eselon_ii),
        "eselon_filter": list(selected_eselons),
        "unit_label": unit_label,
        "eselon_label": eselon_label,
        "has_custom_units": len(selected_unit_eselon_ii) > 1,
        "kpi": {
            "employee_count": employee_count,
            "average_npk": current_metrics["average_npk"],
            "average_nkp_awal": current_metrics["average_nkp_awal"],
            "average_nkp_perhitungan": current_metrics["average_nkp_perhitungan"],
            "average_nkp_akhir": current_metrics["average_nkp_akhir"],
            "comparison": kpi_comparison,
        },
        "status_rows": _build_status_rows(current_metrics, previous_metrics),
        "correction": {
            "count": correction_count,
            "percentage": _percentage(correction_count, employee_count),
            "positive_count": int(current_metrics["correction"]["positive_count"]),
            "negative_count": int(current_metrics["correction"]["negative_count"]),
            "upgraded_to_sangat_istimewa_count": upgraded_count,
            "downgraded_from_sangat_istimewa_count": downgraded_count,
            "top_corrected_units": _build_top_corrected_units(
                resolved_unit_by_id,
                filtered_records,
            ),
        },
        "governance": {
            "hukdis_count": int(current_metrics["hukdis_count"]),
            "hukdis_delta": (
                int(current_metrics["hukdis_count"]) - int(previous_metrics["hukdis_count"])
                if previous_metrics is not None
                else None
            ),
            "dampak_pelanggaran_count": int(current_metrics["dampak_pelanggaran_count"]),
            "dampak_pelanggaran_delta": (
                int(current_metrics["dampak_pelanggaran_count"])
                - int(previous_metrics["dampak_pelanggaran_count"])
                if previous_metrics is not None
                else None
            ),
            "dampak_perilaku_count": int(current_metrics["dampak_perilaku_count"]),
            "dampak_perilaku_delta": (
                int(current_metrics["dampak_perilaku_count"])
                - int(previous_metrics["dampak_perilaku_count"])
                if previous_metrics is not None
                else None
            ),
        },
        "npk_maksimal_top5": npk_maksimal_top5,
        "npk_maksimal_lowest5": npk_maksimal_lowest5,
        "unit_sangat_istimewa": _overview_unit_sangat_istimewa(
            filtered_records,
            previous_records,
        ),
        "eselon_summary": _build_eselon_summary(
            resolved_eselon_by_id,
            filtered_records,
        ),
        "generated_by": (generated_by or "Guest").strip() or "Guest",
        "generated_at": _format_wib_timestamp(),
    }
