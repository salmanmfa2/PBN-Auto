from collections import Counter, OrderedDict
from collections.abc import Mapping
from datetime import date, datetime, timedelta
import math
from numbers import Real
from threading import RLock
from time import monotonic
from typing import Any, NamedTuple

import pandas as pd
from sqlalchemy import select, text
from sqlalchemy.exc import SQLAlchemyError

from app.history_db import engine
from app.models.unit_standard import UnitStandard
from app.repositories import pbn_dashboard_repository
from app.schemas.pbn_dashboard import PbnDashboardFilters
from app.services import unit_standard_service



COLUMN_ALIASES = {
    "sex": ("sex", "jenis kelamin"),
    "age": ("usia (th.)", "usia (th)", "usia"),
    "tmt_jabatan": ("tmt jabatan",),
    "eselon": ("eselon",),
    "education": ("pendidikan terakhir (short)",),
    "education_group": ("rumpun pdd terakhir", "rumpun"),
    "region": ("region homebase",),
    "unit": ("unit eselon ii",),
    "religion": ("agama",),
}

RETIREMENT_60_ESELON_IDS = frozenset({2, 11})
UNSET_ZONA_LABEL = "Belum Diatur"

_DERIVED_CACHE_TTL_SECONDS = 300.0
_MAX_DASHBOARD_RESULT_CACHE = 64
_MAX_ABK_RESULT_CACHE = 16
_dashboard_result_cache: OrderedDict[
    tuple[Any, ...],
    tuple[float, dict[str, Any]],
] = OrderedDict()
_abk_result_cache: OrderedDict[
    tuple[Any, ...],
    tuple[float, dict[str, Any]],
] = OrderedDict()
_derived_cache_lock = RLock()


def _filters_cache_key(filters: PbnDashboardFilters) -> tuple[Any, ...]:
    normalized: list[tuple[str, Any]] = []
    for key, value in filters.model_dump().items():
        if isinstance(value, list):
            normalized.append((key, tuple(sorted(str(item) for item in value))))
        elif isinstance(value, str):
            normalized.append((key, value.strip().casefold()))
        else:
            normalized.append((key, value))
    return tuple(sorted(normalized))


def _cache_read(
    cache: OrderedDict[tuple[Any, ...], tuple[float, dict[str, Any]]],
    key: tuple[Any, ...],
) -> dict[str, Any] | None:
    entry = cache.get(key)
    if entry is None:
        return None
    stored_at, value = entry
    if monotonic() - stored_at > _DERIVED_CACHE_TTL_SECONDS:
        cache.pop(key, None)
        return None
    cache.move_to_end(key)
    return value


def _cache_write(
    cache: OrderedDict[tuple[Any, ...], tuple[float, dict[str, Any]]],
    key: tuple[Any, ...],
    value: dict[str, Any],
    max_size: int,
) -> None:
    cache[key] = (monotonic(), value)
    cache.move_to_end(key)
    while len(cache) > max_size:
        cache.popitem(last=False)


def _load_unit_zona_by_name(db: Any) -> dict[str, str | None]:
    if db is None:
        return {}
    try:
        unit_standard_service.ensure_unit_locations_seeded(db)
        rows = db.execute(select(UnitStandard.unit_name, UnitStandard.zona)).all()
    except SQLAlchemyError:
        return {}
    return {
        str(unit_name).casefold(): zona
        for unit_name, zona in rows
        if unit_name
    }


def _load_unit_region_by_name(db: Any) -> dict[str, str | None]:
    if db is None:
        return {}
    try:
        unit_standard_service.ensure_unit_locations_seeded(db)
        rows = db.execute(select(UnitStandard.unit_name, UnitStandard.region)).all()
    except SQLAlchemyError:
        return {}
    return {
        str(unit_name).casefold(): (str(region).strip() if region else None)
        for unit_name, region in rows
        if unit_name
    }


def _available_unit_regions(db: Any) -> list[str]:
    region_map = _load_unit_region_by_name(db)
    return sorted({region for region in region_map.values() if region}, key=str.casefold)

AGE_GROUPS = ("<20 Th", "20 - 30 Th", "31 - 40 Th", "41 - 50 Th", "51+ Th", "Tidak diketahui")


class FilteredDashboardData(NamedTuple):
    source: pd.DataFrame
    original_source: pd.DataFrame
    columns: dict[str, Any]
    ages: pd.Series
    tenure: pd.Series
    age_range: dict[str, int]
    tenure_range: dict[str, int]
    sheet_name: str


def _normalize_column_name(value: Any) -> str:
    return "".join(character for character in str(value).casefold() if character.isalnum())


def _resolve_alias_columns(
    dataframe: pd.DataFrame,
    aliases_by_name: Mapping[str, tuple[str, ...]],
) -> tuple[dict[str, Any], list[str]]:
    actual_columns = {_normalize_column_name(column): column for column in dataframe.columns}
    resolved: dict[str, Any] = {}
    missing = []
    for key, aliases in aliases_by_name.items():
        column = next(
            (
                actual_columns[normalized_alias]
                for alias in aliases
                if (normalized_alias := _normalize_column_name(alias)) in actual_columns
            ),
            None,
        )
        if column is None:
            missing.append(key)
        else:
            resolved[key] = column
    return resolved, missing


def _resolve_columns(dataframe: pd.DataFrame) -> dict[str, Any]:
    resolved, missing = _resolve_alias_columns(dataframe, COLUMN_ALIASES)
    if missing:
        missing_aliases = [COLUMN_ALIASES[key][0] for key in missing]
        raise ValueError(
            f"Dashboard requires these columns: {', '.join(missing_aliases)}."
        )
    return resolved


def _numeric_range(values: pd.Series) -> dict[str, int]:
    valid = values.dropna()
    if valid.empty:
        return {"min": 0, "max": 0}
    return {"min": math.floor(float(valid.min())), "max": math.ceil(float(valid.max()))}


def _completed_tenure_years(values: pd.Series, today: date) -> pd.Series:
    def parse_date(value: Any) -> date | None:
        if value is None or pd.isna(value):
            return None
        if isinstance(value, datetime):
            return value.date()
        if isinstance(value, date):
            return value
        if isinstance(value, Real) and not isinstance(value, bool):
            if not 10_000 <= value <= 100_000:
                return None
            return (datetime(1899, 12, 30) + timedelta(days=float(value))).date()
        if isinstance(value, str):
            text = value.strip()
            if text.startswith("'"):
                text = text[1:].strip()
            if not text:
                return None
            try:
                return datetime.fromisoformat(text.replace("Z", "+00:00")).date()
            except ValueError:
                for format_string in ("%d/%m/%Y", "%d-%m-%Y", "%Y%m%d"):
                    try:
                        return datetime.strptime(text, format_string).date()
                    except ValueError:
                        continue
        return None

    tenure_years = []
    for value in values:
        start_date = parse_date(value)
        if start_date is None:
            tenure_years.append(pd.NA)
            continue
        years = today.year - start_date.year
        anniversary_not_reached = (start_date.month, start_date.day) > (today.month, today.day)
        tenure_years.append(years - anniversary_not_reached)
    return pd.Series(tenure_years, index=values.index, dtype="Int64")


def _display_category(value: Any) -> str:
    if value is None or pd.isna(value):
        return "Tidak diketahui"
    text = str(value).strip()
    return text or "Tidak diketahui"


def _display_categories(values: pd.Series) -> list[str]:
    """Vectorized ``_display_category`` for whole category columns."""

    if values.empty:
        return []
    texts = values.astype("string").str.strip()
    texts = texts.mask(values.isna() | texts.eq(""), "Tidak diketahui")
    return texts.tolist()


def _parse_birth_date(value: Any) -> date | None:
    if value is None or pd.isna(value):
        return None
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    if isinstance(value, Real) and not isinstance(value, bool):
        if not 10_000 <= value <= 100_000:
            return None
        return (datetime(1899, 12, 30) + timedelta(days=float(value))).date()
    if isinstance(value, str):
        text = value.strip()
        if text.startswith("'"):
            text = text[1:].strip()
        if not text:
            return None
        try:
            return datetime.fromisoformat(text.replace("Z", "+00:00")).date()
        except ValueError:
            for format_string in ("%d/%m/%Y", "%d-%m-%Y", "%Y%m%d", "%Y/%m/%d"):
                try:
                    return datetime.strptime(text, format_string).date()
                except ValueError:
                    continue
    return None


def _add_months(value: date, months: int) -> date:
    month_index = value.month - 1 + months
    year = value.year + month_index // 12
    month = month_index % 12 + 1
    day = min(value.day, _last_day(year, month))
    return date(year, month, day)


def _last_day(year: int, month: int) -> int:
    if month == 12:
        return (date(year + 1, 1, 1) - timedelta(days=1)).day
    return (date(year, month + 1, 1) - timedelta(days=1)).day


def _format_age_years_months(birth_date: date, today: date) -> str:
    if today < birth_date:
        return "0 Y 0 M"
    years = today.year - birth_date.year
    months = today.month - birth_date.month
    if today.day < birth_date.day:
        months -= 1
    if months < 0:
        years -= 1
        months += 12
    return f"{years} Y {months} M"


def _iter_nearing_retirement_rows(
    source: pd.DataFrame,
    today: date,
    months: int = 3,
) -> list[tuple[pd.Series, date, date]]:
    birth_date_column = next(
        (
            column
            for column in source.columns
            if _normalize_column_name(column) == "tanggallahir"
        ),
        None,
    )
    if birth_date_column is None:
        return []
    eselon_id_column = next(
        (
            column
            for column in source.columns
            if _normalize_column_name(column) == "eselonid"
        ),
        None,
    )
    eselon_label_column = next(
        (
            column
            for column in source.columns
            if _normalize_column_name(column) == "eselon"
        ),
        None,
    )
    if eselon_id_column is None and eselon_label_column is None:
        return []
    three_month_end = _add_months(today, months)
    matches: list[tuple[pd.Series, date, date]] = []
    for _, row in source.iterrows():
        birth_date = _parse_birth_date(row[birth_date_column])
        if birth_date is None:
            continue
        eselon_id = 0
        if eselon_id_column is not None:
            raw_eselon_id = row[eselon_id_column]
            try:
                eselon_id = int(raw_eselon_id)
            except (TypeError, ValueError):
                eselon_id = 0
        elif eselon_label_column is not None:
            label = _display_category(row[eselon_label_column]).casefold()
            if label in {"ii.a", "fungs. ahli madya"}:
                eselon_id = 2 if label == "ii.a" else 11
        retirement_age = 60 if eselon_id in RETIREMENT_60_ESELON_IDS else 58
        retirement_date = _add_months(birth_date, retirement_age * 12)
        if today < retirement_date <= three_month_end:
            matches.append((row, birth_date, retirement_date))
    return matches


def _count_nearing_retirement(source: pd.DataFrame, today: date) -> int:
    return len(_iter_nearing_retirement_rows(source, today))


RETIREMENT_HORIZONS = (
    (3, "3 Bulan"),
    (6, "6 Bulan"),
    (12, "1 Tahun"),
    (36, "3 Tahun"),
    (60, "5 Tahun"),
)
ROTATION_THRESHOLD_YEARS = 4
TENURE_GROUPS = ("<1 Th", "1 - 3 Th", "4 - 5 Th", "6+ Th", "Tidak diketahui")
ESELON_GROUP_ORDER = (
    "Eselon II",
    "Eselon III",
    "Eselon IV",
    "Fungsional",
    "Pelaksana",
    "Lainnya",
    "Tidak diketahui",
)


def _eselon_group(value: Any) -> str:
    text = _display_category(value)
    if text == "Tidak diketahui":
        return text
    head = text.split(".")[0].strip().upper()
    if head in {"II", "III", "IV"}:
        return f"Eselon {head}"
    lowered = text.casefold()
    if "fungs" in lowered:
        return "Fungsional"
    if "pelaksana" in lowered:
        return "Pelaksana"
    return "Lainnya"


def _tenure_group(value: Any) -> str:
    if pd.isna(value):
        return "Tidak diketahui"
    if value < 1:
        return "<1 Th"
    if value <= 3:
        return "1 - 3 Th"
    if value <= 5:
        return "4 - 5 Th"
    return "6+ Th"


def _tenure_distribution(tenure: pd.Series) -> list[dict[str, Any]]:
    total = len(tenure)
    counts = Counter(_tenure_group(value) for value in tenure.tolist())
    return [
        {
            "label": group,
            "count": counts.get(group, 0),
            "percentage": round(counts.get(group, 0) * 100 / total, 1) if total else 0,
        }
        for group in TENURE_GROUPS
    ]


def _rotation_mask(tenure: pd.Series) -> pd.Series:
    return tenure.ge(ROTATION_THRESHOLD_YEARS).fillna(False).astype(bool)


def _build_retirement_forecast(
    source: pd.DataFrame,
    columns: Mapping[str, Any],
    today: date,
) -> list[dict[str, Any]]:
    longest = RETIREMENT_HORIZONS[-1][0]
    rows = _iter_nearing_retirement_rows(source, today, longest)
    unit_column = columns["unit"]
    eselon_column = columns["eselon"]
    forecast = []
    for months, label in RETIREMENT_HORIZONS:
        horizon_end = _add_months(today, months)
        selected = [row for row, _, retirement_date in rows if retirement_date <= horizon_end]
        eselon_counts = Counter(_eselon_group(row[eselon_column]) for row in selected)
        unit_counts = Counter(_display_category(row[unit_column]) for row in selected)
        forecast.append(
            {
                "months": months,
                "label": label,
                "total": len(selected),
                "by_eselon": [
                    {"label": group, "count": eselon_counts[group]}
                    for group in ESELON_GROUP_ORDER
                    if eselon_counts.get(group)
                ],
                "top_units": [
                    {"label": unit, "count": count}
                    for unit, count in sorted(
                        unit_counts.items(),
                        key=lambda item: (-item[1], item[0].casefold()),
                    )[:5]
                ],
            }
        )
    return forecast


def _build_retirement_summary(
    source: pd.DataFrame,
    columns: Mapping[str, Any],
    today: date,
) -> tuple[int, list[dict[str, Any]]]:
    """Count and forecast retirements in a single pass over the source rows.

    ``_count_nearing_retirement`` and ``_build_retirement_forecast`` used to
    walk the frame twice with ``iterrows``; this walks it once with plain tuples.
    """

    birth_date_column = next(
        (
            column
            for column in source.columns
            if _normalize_column_name(column) == "tanggallahir"
        ),
        None,
    )
    eselon_id_column = next(
        (
            column
            for column in source.columns
            if _normalize_column_name(column) == "eselonid"
        ),
        None,
    )
    eselon_label_column = next(
        (
            column
            for column in source.columns
            if _normalize_column_name(column) == "eselon"
        ),
        None,
    )
    if birth_date_column is None or (
        eselon_id_column is None and eselon_label_column is None
    ):
        return 0, []

    longest_months = RETIREMENT_HORIZONS[-1][0]
    longest_end = _add_months(today, longest_months)
    birth_position = source.columns.get_loc(birth_date_column)
    eselon_id_position = (
        source.columns.get_loc(eselon_id_column)
        if eselon_id_column is not None
        else None
    )
    eselon_label_position = (
        source.columns.get_loc(eselon_label_column)
        if eselon_label_column is not None
        else None
    )
    unit_position = source.columns.get_loc(columns["unit"])
    eselon_position = source.columns.get_loc(columns["eselon"])

    entries: list[tuple[date, str, str]] = []
    for row in source.itertuples(index=False, name=None):
        birth_date = _parse_birth_date(row[birth_position])
        if birth_date is None:
            continue
        eselon_id = 0
        if eselon_id_position is not None:
            try:
                eselon_id = int(row[eselon_id_position])
            except (TypeError, ValueError):
                eselon_id = 0
        elif eselon_label_position is not None:
            label = _display_category(row[eselon_label_position]).casefold()
            if label in {"ii.a", "fungs. ahli madya"}:
                eselon_id = 2 if label == "ii.a" else 11
        retirement_age = 60 if eselon_id in RETIREMENT_60_ESELON_IDS else 58
        retirement_date = _add_months(birth_date, retirement_age * 12)
        if today < retirement_date <= longest_end:
            entries.append(
                (
                    retirement_date,
                    _eselon_group(row[eselon_position]),
                    _display_category(row[unit_position]),
                )
            )

    three_month_end = _add_months(today, 3)
    count = sum(1 for retirement_date, _, _ in entries if retirement_date <= three_month_end)

    forecast: list[dict[str, Any]] = []
    for months, label in RETIREMENT_HORIZONS:
        horizon_end = _add_months(today, months)
        selected = [
            (eselon_group, unit)
            for retirement_date, eselon_group, unit in entries
            if retirement_date <= horizon_end
        ]
        eselon_counts = Counter(eselon_group for eselon_group, _ in selected)
        unit_counts = Counter(unit for _, unit in selected)
        forecast.append(
            {
                "months": months,
                "label": label,
                "total": len(selected),
                "by_eselon": [
                    {"label": group, "count": eselon_counts[group]}
                    for group in ESELON_GROUP_ORDER
                    if eselon_counts.get(group)
                ],
                "top_units": [
                    {"label": unit, "count": count_value}
                    for unit, count_value in sorted(
                        unit_counts.items(),
                        key=lambda item: (-item[1], item[0].casefold()),
                    )[:5]
                ],
            }
        )
    return count, forecast


def _distribution(values: list[str], total: int) -> list[dict[str, Any]]:
    counts = Counter(values)
    return [
        {
            "label": label,
            "count": count,
            "percentage": round(count * 100 / total, 1) if total else 0,
        }
        for label, count in sorted(counts.items(), key=lambda item: (-item[1], item[0].casefold()))
    ]


def _age_group(value: Any) -> str:
    if pd.isna(value):
        return "Tidak diketahui"
    if value < 20:
        return "<20 Th"
    if value <= 30:
        return "20 - 30 Th"
    if value <= 40:
        return "31 - 40 Th"
    if value <= 50:
        return "41 - 50 Th"
    return "51+ Th"


def _get_filtered_dashboard_data(
    dataset_id: str,
    sheet_name: str | None,
    filters: PbnDashboardFilters,
    today: date | None = None,
) -> FilteredDashboardData:
    source, sheet_name = pbn_dashboard_repository.load_dataset_sheet(
        dataset_id,
        sheet_name,
    )
    return _filter_dashboard_data(source, filters, sheet_name, today)


def _filter_dashboard_data(
    source: pd.DataFrame,
    filters: PbnDashboardFilters,
    sheet_name: str,
    today: date | None = None,
    db: Any = None,
) -> FilteredDashboardData:
    original_source = source
    columns = _resolve_columns(source)
    current_date = today or date.today()
    ages = pd.to_numeric(source[columns["age"]], errors="coerce")
    tenure = _completed_tenure_years(source[columns["tmt_jabatan"]], current_date)
    age_range = _numeric_range(ages)
    tenure_range = _numeric_range(tenure)

    if filters.age_min is not None or filters.age_max is not None:
        minimum = filters.age_min if filters.age_min is not None else age_range["min"]
        maximum = filters.age_max if filters.age_max is not None else age_range["max"]
        if minimum > maximum:
            raise ValueError("Age minimum cannot be greater than age maximum.")
        if minimum > age_range["min"] or maximum < age_range["max"]:
            source = source.loc[ages.notna() & ages.between(minimum, maximum)]
            ages = ages.loc[source.index]
            tenure = tenure.loc[source.index]

    if filters.tenure_min is not None or filters.tenure_max is not None:
        minimum = filters.tenure_min if filters.tenure_min is not None else tenure_range["min"]
        maximum = filters.tenure_max if filters.tenure_max is not None else tenure_range["max"]
        if minimum > maximum:
            raise ValueError("Tenure minimum cannot be greater than tenure maximum.")
        if minimum > tenure_range["min"] or maximum < tenure_range["max"]:
            source = source.loc[tenure.notna() & tenure.between(minimum, maximum)]
            ages = ages.loc[source.index]
            tenure = tenure.loc[source.index]

    categorical_filters = (
        ("eselon", filters.eselon),
        ("education", filters.education),
        ("region", filters.region),
        ("unit", filters.unit),
        ("education_group", filters.rumpun),
    )
    for column_key, selected_values in categorical_filters:
        if selected_values:
            values = source[columns[column_key]].map(_display_category)
            source = source.loc[values.isin(selected_values)]
            ages = ages.loc[source.index]
            tenure = tenure.loc[source.index]

    if filters.zona:
        unit_col = next(
            (
                col
                for col in source.columns
                if _normalize_column_name(col) == "unitkerja"
            ),
            None,
        ) or columns["unit"]
        unit_zona_map = _load_unit_zona_by_name(db)
        row_zonas = source[unit_col].map(
            lambda value: unit_zona_map.get(
                unit_standard_service.normalize_unit_kerja_name(value).casefold()
            )
            or UNSET_ZONA_LABEL
        )
        source = source.loc[row_zonas.isin(filters.zona)]
        ages = ages.loc[source.index]
        tenure = tenure.loc[source.index]

    if filters.unit_region:
        unit_col = next(
            (
                col
                for col in source.columns
                if _normalize_column_name(col) == "unitkerja"
            ),
            None,
        ) or columns["unit"]
        unit_region_map = _load_unit_region_by_name(db)
        row_regions = source[unit_col].map(
            lambda value: unit_region_map.get(
                unit_standard_service.normalize_unit_kerja_name(value).casefold()
            )
            or UNSET_ZONA_LABEL
        )
        source = source.loc[row_regions.isin(filters.unit_region)]
        ages = ages.loc[source.index]
        tenure = tenure.loc[source.index]

    name_query = filters.name.strip().casefold()
    if name_query:
        name_columns, _ = _resolve_alias_columns(
            source,
            {
                "name": ("nama gelar", "nama", "nama/nip", "nama lengkap"),
            },
        )
        name_column = name_columns.get("name")
        if name_column is not None:
            names = source[name_column].map(
                lambda value: "" if value is None or pd.isna(value) else str(value).casefold()
            )
            escaped_query = name_query.replace("!", "!!").replace("%", "!%").replace("_", "!_")
            source = source.loc[names.str.contains(escaped_query, regex=False, na=False)]
            ages = ages.loc[source.index]
            tenure = tenure.loc[source.index]

    return FilteredDashboardData(
        source=source,
        original_source=original_source,
        columns=columns,
        ages=ages,
        tenure=tenure,
        age_range=age_range,
        tenure_range=tenure_range,
        sheet_name=sheet_name,
    )


def _available_values(source: pd.DataFrame, column: Any) -> list[str]:
    raw = source[column]
    present = raw[raw.notna()]
    if present.empty:
        return []
    texts = present.astype(str).str.strip()
    texts = texts[texts != ""]
    return sorted(set(texts.tolist()), key=str.casefold)


def build_pbn_dashboard(
    dataset_id: str,
    sheet_name: str | None,
    filters: PbnDashboardFilters,
    today: date | None = None,
) -> dict[str, Any]:
    data = _get_filtered_dashboard_data(
        dataset_id, sheet_name, filters, today
    )
    return _build_dashboard_result(data, dataset_id, today or date.today())


def build_pbnopen_dashboard(
    filters: PbnDashboardFilters,
    today: date | None = None,
    db: Any = None,
    use_cache: bool = False,
) -> dict[str, Any]:
    effective_today = today or date.today()
    cache_key: tuple[Any, ...] | None = None
    generation_before = pbn_dashboard_repository.get_source_generation()
    revision_before = unit_standard_service.get_standards_revision()
    if use_cache:
        cache_key = (
            generation_before,
            revision_before,
            _filters_cache_key(filters),
            effective_today,
        )
        with _derived_cache_lock:
            cached = _cache_read(_dashboard_result_cache, cache_key)
        if cached is not None:
            return cached

    source = pbn_dashboard_repository.load_pbnopen_source()
    generation_loaded = pbn_dashboard_repository.get_source_generation()
    revision_loaded = unit_standard_service.get_standards_revision()
    data = _filter_dashboard_data(
        source,
        filters,
        "fetch_pbnopen",
        effective_today,
        db=db,
    )
    result = _build_dashboard_result(
        data,
        "pbncleaner.fetch_pbnopen",
        effective_today,
        db=db,
    )

    if cache_key is not None:
        generation_after = pbn_dashboard_repository.get_source_generation()
        revision_after = unit_standard_service.get_standards_revision()
        if (generation_after, revision_after) == (generation_loaded, revision_loaded):
            with _derived_cache_lock:
                _cache_write(
                    _dashboard_result_cache,
                    (generation_after, revision_after, cache_key[2], effective_today),
                    result,
                    _MAX_DASHBOARD_RESULT_CACHE,
                )
    return result


def _build_dashboard_result(
    data: FilteredDashboardData,
    dataset_id: str,
    today: date | None = None,
    db: Any = None,
) -> dict[str, Any]:
    source = data.source
    columns = data.columns
    total = len(source)
    age_counts = Counter(_age_group(value) for value in data.ages.tolist())
    age_distribution = [
        {
            "label": group,
            "count": age_counts.get(group, 0),
            "percentage": round(age_counts.get(group, 0) * 100 / total, 1) if total else 0,
        }
        for group in AGE_GROUPS
    ]

    retirement_count = 0
    retirement_forecast: list[dict[str, Any]] = []
    current_date = today or date.today()
    if dataset_id == "pbncleaner.fetch_pbnopen":
        retirement_count, retirement_forecast = _build_retirement_summary(
            source,
            columns,
            current_date,
        )
    tenure = data.tenure

    return {
        "dataset_id": dataset_id,
        "sheet_name": data.sheet_name,
        "total_employees": total,
        "retirement_count": retirement_count,
        "retirement_forecast": retirement_forecast,
        "rotation_count": int(_rotation_mask(tenure).sum()),
        "tenure_distribution": _tenure_distribution(tenure),
        "sex_distribution": _distribution(
            _display_categories(source[columns["sex"]]), total
        ),
        "age_group_distribution": age_distribution,
        "region_distribution": _distribution(
            _display_categories(source[columns["region"]]), total
        ),
        "education_level_distribution": _distribution(
            _display_categories(source[columns["education"]]), total
        ),
        "education_group_distribution": _distribution(
            _display_categories(source[columns["education_group"]]), total
        ),
        "unit_distribution": _distribution(
            _display_categories(source[columns["unit"]]), total
        ),
        "religion_distribution": _distribution(
            _display_categories(source[columns["religion"]]), total
        ),
        "available_filters": {
            "age": data.age_range,
            "tenure": data.tenure_range,
            "eselon": _available_values(data.original_source, columns["eselon"]),
            "education": _available_values(data.original_source, columns["education"]),
            "region": _available_values(data.original_source, columns["region"]),
            "unit": _available_values(data.original_source, columns["unit"]),
            "rumpun": _available_values(
                data.original_source,
                columns["education_group"],
            ),
            "zona": (
                [*unit_standard_service.UNIT_ZONA_VALUES, UNSET_ZONA_LABEL]
                if dataset_id == "pbncleaner.fetch_pbnopen"
                else []
            ),
            "unit_region": (
                _available_unit_regions(db)
                if dataset_id == "pbncleaner.fetch_pbnopen"
                else []
            ),
        },
    }


PEOPLE_COLUMN_ALIASES = {
    "Nama": ("nama", "nama gelar", "nama/nip", "nama lengkap"),
    "Eselon": ("eselon",),
    "Jabatan": ("jabatan", "jabatan saat ini", "jabatan lama"),
    "Pendidikan Terakhir (Th.)": (
        "pendidikan terakhir (th.)",
        "pendidikan terakhir",
        "pendidikan terakhir (short)",
    ),
    "Jurusan": ("jurusan",),
    "Universitas/Sekolah Tinggi": ("universitas/sekolah tinggi", "universitas"),
    "NIP": ("nip",),
    "Eselon ID": ("eselon_id", "eselon id"),
    "Gol": ("gol", "golongan"),
    "Pangkat": ("pangkat",),
    "Unit Eselon II": ("unit eselon ii",),
    "Unit Eselon III": ("unit eselon iii",),
    "Unit Eselon IV": ("unit eselon iv",),
    "Tanggal Lahir": ("tanggal lahir",),
    "Usia": ("usia (th.)", "usia (th)", "usia"),
    "Agama": ("agama",),
    "Sex": ("sex", "jenis kelamin"),
    "Region Homebase": ("region homebase", "region"),
    "Homebase": ("homebase",),
    "Rumpun Pendidikan": ("rumpun pdd terakhir", "rumpun", "rumpun pendidikan"),
}

PEOPLE_CORE_COLUMN_NAMES = (
    "Nama",
    "Eselon",
    "Jabatan",
    "Pendidikan Terakhir (Th.)",
    "Jurusan",
    "Universitas/Sekolah Tinggi",
)


def _resolve_people_columns(source: pd.DataFrame) -> dict[str, Any]:
    aliases = {
        name: aliases
        for name, aliases in PEOPLE_COLUMN_ALIASES.items()
        if name in PEOPLE_CORE_COLUMN_NAMES
    }
    resolved, missing = _resolve_alias_columns(source, aliases)
    if missing:
        raise ValueError(f"People table requires these columns: {', '.join(missing)}.")
    optional_aliases = {
        name: aliases
        for name, aliases in PEOPLE_COLUMN_ALIASES.items()
        if name not in PEOPLE_CORE_COLUMN_NAMES
    }
    optional_resolved, _ = _resolve_alias_columns(source, optional_aliases)
    resolved.update(optional_resolved)
    return resolved


def get_pbn_dashboard_people(
    dataset_id: str,
    sheet_name: str | None,
    filters: PbnDashboardFilters,
    today: date | None = None,
) -> dict[str, Any]:
    data = _get_filtered_dashboard_data(
        dataset_id, sheet_name, filters, today
    )
    return _build_dashboard_people_result(data.source, dataset_id, data.sheet_name)


def get_pbnopen_dashboard_people(
    filters: PbnDashboardFilters,
    today: date | None = None,
    db: Any = None,
) -> dict[str, Any]:
    original_source = pbn_dashboard_repository.load_pbnopen_source()
    data = _filter_dashboard_data(
        original_source,
        filters,
        "fetch_pbnopen",
        today,
        db=db,
    )
    return _build_dashboard_people_result(
        data.source,
        "pbncleaner.fetch_pbnopen",
        data.sheet_name,
    )


def _build_dashboard_people_result(
    source: pd.DataFrame,
    dataset_id: str,
    sheet_name: str,
) -> dict[str, Any]:
    columns = _resolve_people_columns(source)
    output_columns = list(columns.items())
    positions = [
        source.columns.get_loc(source_column)
        for _, source_column in output_columns
    ]
    people = []
    for row_number, row in enumerate(
        source.itertuples(index=False, name=None),
        start=1,
    ):
        person = {"index": row_number}
        for (output_name, _), position in zip(output_columns, positions):
            value = row[position]
            person[output_name] = None if value is None or pd.isna(value) else str(value)
        people.append(person)
    return {"dataset_id": dataset_id, "sheet_name": sheet_name, "people": people}



RETIREMENT_COLUMN_ALIASES = {
    "nip": ("nip",),
    "nama_gelar": ("nama gelar", "nama", "nama/nip", "nama lengkap"),
    "unit_eselon_ii": ("unit eselon ii",),
    "jabatan": ("jabatan", "jabatan saat ini", "jabatan lama"),
    "eselon": ("eselon",),
    "tmt_jabatan": ("tmt jabatan",),
}


def _row_text(row: pd.Series, column_name: str | None) -> str | None:
    if column_name is None:
        return None
    value = row[column_name]
    if value is None or pd.isna(value):
        return None
    text = str(value).strip()
    return text or None


def _format_date_id(value: date) -> str:
    return value.strftime("%d/%m/%Y")


def get_pbnopen_retirement_people(
    filters: PbnDashboardFilters,
    today: date | None = None,
    horizon_months: int = 3,
    db: Any = None,
) -> dict[str, Any]:
    if not 1 <= horizon_months <= 120:
        raise ValueError("Retirement horizon must be between 1 and 120 months.")
    effective_today = today or date.today()
    original_source = pbn_dashboard_repository.load_pbnopen_source()
    data = _filter_dashboard_data(
        original_source,
        filters,
        "fetch_pbnopen",
        effective_today,
        db=db,
    )
    resolved, _ = _resolve_alias_columns(data.source, RETIREMENT_COLUMN_ALIASES)
    matches = _iter_nearing_retirement_rows(
        data.source,
        effective_today,
        horizon_months,
    )
    matches.sort(
        key=lambda item: (
            item[2],
            (_row_text(item[0], resolved.get("nama_gelar")) or "").casefold(),
        )
    )
    people = [
        {
            "nip": _row_text(row, resolved.get("nip")),
            "nama_gelar": _row_text(row, resolved.get("nama_gelar")),
            "unit_eselon_ii": _row_text(row, resolved.get("unit_eselon_ii")),
            "jabatan": _row_text(row, resolved.get("jabatan")),
            "eselon": _row_text(row, resolved.get("eselon")),
            "age": _format_age_years_months(birth_date, effective_today),
            "tanggal_pensiun": _format_date_id(retirement_date),
        }
        for row, birth_date, retirement_date in matches
    ]
    return {
        "dataset_id": "pbncleaner.fetch_pbnopen",
        "sheet_name": data.sheet_name,
        "people": people,
    }


def get_pbnopen_rotation_people(
    filters: PbnDashboardFilters,
    today: date | None = None,
    db: Any = None,
) -> dict[str, Any]:
    effective_today = today or date.today()
    original_source = pbn_dashboard_repository.load_pbnopen_source()
    data = _filter_dashboard_data(
        original_source,
        filters,
        "fetch_pbnopen",
        effective_today,
        db=db,
    )
    resolved, _ = _resolve_alias_columns(data.source, RETIREMENT_COLUMN_ALIASES)
    tmt_column = data.columns["tmt_jabatan"]
    tenure = _completed_tenure_years(data.source[tmt_column], effective_today)
    selected = data.source.loc[_rotation_mask(tenure)]
    entries = []
    for _, row in selected.iterrows():
        start_date = _parse_birth_date(row[tmt_column])
        entries.append((row, start_date))
    entries.sort(
        key=lambda item: (
            item[1] or effective_today,
            (_row_text(item[0], resolved.get("nama_gelar")) or "").casefold(),
        )
    )
    people = [
        {
            "nip": _row_text(row, resolved.get("nip")),
            "nama_gelar": _row_text(row, resolved.get("nama_gelar")),
            "unit_eselon_ii": _row_text(row, resolved.get("unit_eselon_ii")),
            "jabatan": _row_text(row, resolved.get("jabatan")),
            "eselon": _row_text(row, resolved.get("eselon")),
            "tmt_jabatan": _format_date_id(start_date) if start_date else None,
            "masa_jabatan": (
                _format_age_years_months(start_date, effective_today)
                if start_date
                else f"≥ {ROTATION_THRESHOLD_YEARS} Y"
            ),
        }
        for row, start_date in entries
    ]
    return {
        "dataset_id": "pbncleaner.fetch_pbnopen",
        "sheet_name": data.sheet_name,
        "threshold_years": ROTATION_THRESHOLD_YEARS,
        "people": people,
    }


def _pct_or_none(bezetting: int, standard: int | None) -> float | None:
    if standard is None or standard <= 0:
        return None
    return round(bezetting * 100.0 / standard, 1)


def _load_eselon_id_by_label() -> dict[str, int]:
    try:
        with engine.connect() as connection:
            rows = connection.execute(
                text("SELECT `eselon_id`, `value` FROM `pbncleaner`.`ref_eselon`")
            ).mappings().all()
    except SQLAlchemyError:
        return {}
    mapping: dict[str, int] = {}
    for row in rows:
        raw_val = row["value"]
        raw_id = row["eselon_id"]
        if raw_val is None or raw_id is None:
            continue
        label = str(raw_val).strip().casefold()
        if label:
            try:
                mapping[label] = int(raw_id)
            except (TypeError, ValueError):
                continue
    return mapping


def _load_dt_employee_eselon_by_nip() -> dict[str, int]:
    try:
        with engine.connect() as connection:
            rows = connection.execute(
                text("SELECT `NIP`, `eselon_id` FROM `pbncleaner`.`dt_employee`")
            ).mappings().all()
    except SQLAlchemyError:
        return {}
    mapping: dict[str, int] = {}
    for row in rows:
        raw_nip = row["NIP"]
        raw_id = row["eselon_id"]
        if raw_nip is None or raw_id is None:
            continue
        nip = str(raw_nip).strip().lstrip("'")
        if nip:
            try:
                mapping[nip] = int(raw_id)
            except (TypeError, ValueError):
                continue
    return mapping


def get_pbnopen_abk_map(
    filters: PbnDashboardFilters,
    db: Any,
    today: date | None = None,
    use_cache: bool = False,
) -> dict[str, Any]:
    effective_today = today or date.today()
    generation_before = pbn_dashboard_repository.get_source_generation()
    revision_before = unit_standard_service.get_standards_revision()
    cache_key: tuple[Any, ...] | None = None
    if use_cache:
        cache_key = (
            generation_before,
            revision_before,
            _filters_cache_key(filters),
            effective_today,
        )
        with _derived_cache_lock:
            cached = _cache_read(_abk_result_cache, cache_key)
        if cached is not None:
            return cached

    original_source = pbn_dashboard_repository.load_pbnopen_source()
    generation_loaded = pbn_dashboard_repository.get_source_generation()
    revision_loaded = unit_standard_service.get_standards_revision()
    data = _filter_dashboard_data(
        original_source,
        filters,
        "fetch_pbnopen",
        effective_today,
        db=db,
    )
    source = data.source
    standards_data = unit_standard_service.list_unit_standards(db)
    unit_col = next(
        (
            col
            for col in source.columns
            if _normalize_column_name(col) == "unitkerja"
        ),
        None,
    )
    if unit_col is None:
        unit_col = data.columns["unit"]

    eselon_id_col = next(
        (
            col
            for col in source.columns
            if _normalize_column_name(col) == "eselonid"
        ),
        None,
    )
    nip_col = next(
        (
            col
            for col in source.columns
            if _normalize_column_name(col) == "nip"
        ),
        None,
    )
    eselon_id_by_label = _load_eselon_id_by_label() if eselon_id_col is None else {}
    eselon_id_by_nip: dict[str, int] | None = None
    birth_col = next(
        (
            col
            for col in source.columns
            if _normalize_column_name(col) == "tanggallahir"
        ),
        None,
    )
    eselon_label_col = data.columns["eselon"]
    one_year_end = _add_months(effective_today, 12)
    unit_position = source.columns.get_loc(unit_col)
    eselon_position = source.columns.get_loc(eselon_label_col)
    eselon_id_position = (
        source.columns.get_loc(eselon_id_col)
        if eselon_id_col is not None
        else None
    )
    nip_position = source.columns.get_loc(nip_col) if nip_col is not None else None
    birth_position = (
        source.columns.get_loc(birth_col)
        if birth_col is not None
        else None
    )

    counts_by_unit: dict[str, dict[str, int]] = {}
    for row in source.itertuples(index=False, name=None):
        unit_name = unit_standard_service.normalize_unit_kerja_name(
            row[unit_position]
        )
        if not unit_name:
            continue
        key = unit_name.casefold()
        bucket = counts_by_unit.setdefault(
            key,
            {
                "total": 0,
                "staff": 0,
                "ret_total": 0,
                "ret_staff": 0,
            },
        )
        bucket["total"] += 1

        eselon_id = 0
        if eselon_id_position is not None:
            try:
                eselon_id = int(row[eselon_id_position])
            except (TypeError, ValueError):
                eselon_id = 0
        else:
            label = _display_category(row[eselon_position]).casefold()
            if label in eselon_id_by_label:
                eselon_id = eselon_id_by_label[label]
            elif label == "ii.b" and "ii.a" in eselon_id_by_label:
                eselon_id = eselon_id_by_label["ii.a"]
            if eselon_id == 0 and nip_position is not None:
                if eselon_id_by_nip is None:
                    eselon_id_by_nip = _load_dt_employee_eselon_by_nip()
                nip_val = str(row[nip_position] or "").strip().lstrip("'")
                if nip_val in eselon_id_by_nip:
                    eselon_id = eselon_id_by_nip[nip_val]
            if eselon_id == 0:
                if label in {"ii.a", "fungs. ahli madya"}:
                    eselon_id = 2 if label == "ii.a" else 11

        is_staff = eselon_id in unit_standard_service.STAFF_ESELON_IDS
        if is_staff:
            bucket["staff"] += 1

        if birth_position is not None:
            birth_date = _parse_birth_date(row[birth_position])
            if birth_date is not None:
                ret_age = 60 if eselon_id in RETIREMENT_60_ESELON_IDS else 58
                ret_date = _add_months(birth_date, ret_age * 12)
                if effective_today < ret_date <= one_year_end:
                    bucket["ret_total"] += 1
                    if is_staff:
                        bucket["ret_staff"] += 1

    unit_items: list[dict[str, Any]] = []
    overall_total_bez = 0
    overall_total_std = 0
    overall_staff_bez = 0
    overall_staff_std = 0
    configured_total_units = 0
    configured_staff_units = 0
    mapped_units = 0
    active_unit_count = 0

    selected_zona_set = set(filters.zona) if filters.zona else None
    selected_unit_region_set = set(filters.unit_region) if filters.unit_region else None

    for std_unit in standards_data["units"]:
        unit_zona = std_unit.get("zona")
        if selected_zona_set is not None and (unit_zona or UNSET_ZONA_LABEL) not in selected_zona_set:
            continue
        unit_region = std_unit.get("region")
        if selected_unit_region_set is not None and (unit_region or UNSET_ZONA_LABEL) not in selected_unit_region_set:
            continue
        key = std_unit["unit_name"].casefold()
        bucket = counts_by_unit.get(key, {"total": 0, "staff": 0, "ret_total": 0, "ret_staff": 0})
        total_bez = bucket["total"]
        staff_bez = bucket["staff"]
        total_std = std_unit["total_standard"]
        staff_std = std_unit["staff_standard"]
        is_active = bool(std_unit.get("is_active", True))

        if is_active:
            active_unit_count += 1
            if std_unit["latitude"] is not None and std_unit["longitude"] is not None:
                mapped_units += 1
            if total_std is not None and total_std > 0:
                configured_total_units += 1
                overall_total_bez += total_bez
                overall_total_std += total_std
            if staff_std is not None and staff_std > 0:
                configured_staff_units += 1
                overall_staff_bez += staff_bez
                overall_staff_std += staff_std

        unit_items.append(
            {
                "id": std_unit["id"],
                "unit_name": std_unit["unit_name"],
                "kode_unit": std_unit["kode_unit"],
                "unit_type": std_unit["unit_type"],
                "kelas": std_unit["kelas"],
                "provinsi": std_unit["provinsi"],
                "region": std_unit["region"],
                "latitude": std_unit["latitude"],
                "longitude": std_unit["longitude"],
                "total_bezetting": total_bez,
                "total_standard": total_std,
                "total_fulfillment_pct": _pct_or_none(total_bez, total_std),
                "staff_bezetting": staff_bez,
                "staff_standard": staff_std,
                "staff_fulfillment_pct": _pct_or_none(staff_bez, staff_std),
                "retiring_1y_total": bucket["ret_total"],
                "retiring_1y_staff": bucket["ret_staff"],
                "zona": unit_zona,
                "is_active": is_active,
            }
        )

    result = {
        "dataset_id": "pbncleaner.fetch_pbnopen",
        "sheet_name": data.sheet_name,
        "summary": {
            "total_units": active_unit_count,
            "mapped_units": mapped_units,
            "configured_total_units": configured_total_units,
            "configured_staff_units": configured_staff_units,
            "overall_total_bezetting": overall_total_bez,
            "overall_total_standard": overall_total_std,
            "overall_total_fulfillment_pct": _pct_or_none(overall_total_bez, overall_total_std),
            "overall_staff_bezetting": overall_staff_bez,
            "overall_staff_standard": overall_staff_std,
            "overall_staff_fulfillment_pct": _pct_or_none(overall_staff_bez, overall_staff_std),
        },
        "units": unit_items,
    }
    if cache_key is not None:
        generation_after = pbn_dashboard_repository.get_source_generation()
        revision_after = unit_standard_service.get_standards_revision()
        if (generation_after, revision_after) == (generation_loaded, revision_loaded):
            with _derived_cache_lock:
                _cache_write(
                    _abk_result_cache,
                    (generation_after, revision_after, cache_key[2], effective_today),
                    result,
                    _MAX_ABK_RESULT_CACHE,
                )
    return result
