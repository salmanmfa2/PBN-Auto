from datetime import datetime
from io import BytesIO
import math
from typing import Any

from openpyxl import Workbook
from openpyxl.cell import WriteOnlyCell
from openpyxl.cell.cell import ILLEGAL_CHARACTERS_RE
from openpyxl.styles import Font
import pandas as pd
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.history_db import engine
from app.repositories import pbn_dashboard_repository
from app.schemas.pbn_dashboard import PbnDashboardFilters, PbnDownloadRequest
from app.services import pbn_dashboard_service, unit_standard_service


LOCATION_REFERENCE_COLUMNS: tuple[tuple[str, str, str], ...] = (
    ("ref_abk:kode_unit", "Ref Lokasi · Kode Unit", "kode_unit"),
    ("ref_abk:nomenklatur", "Ref Lokasi · Nomenklatur", "nomenklatur"),
    ("ref_abk:unit_type", "Ref Lokasi · Tipe Unit", "unit_type"),
    ("ref_abk:kelas", "Ref Lokasi · Kelas", "kelas"),
    ("ref_abk:provinsi", "Ref Lokasi · Provinsi", "provinsi"),
    ("ref_abk:region", "Ref Lokasi · Region", "region"),
    ("ref_abk:latitude", "Ref Lokasi · Latitude", "latitude"),
    ("ref_abk:longitude", "Ref Lokasi · Longitude", "longitude"),
    ("ref_abk:total_standard", "Ref Lokasi · Standar ABK Total", "total_standard"),
    ("ref_abk:staff_standard", "Ref Lokasi · Standar ABK Staf", "staff_standard"),
    ("ref_abk:zona", "Ref Lokasi · Zona Unit", "zona"),
)

REF_KEY_DEFINITIONS: tuple[tuple[str, str, str, str, str], ...] = (
    ("ref_key:pangkat_id", "Ref Key · pangkat_id", "Pangkat", "ref_pangkat", "pangkat_id"),
    ("ref_key:eselon_id", "Ref Key · eselon_id", "Eselon", "ref_eselon", "eselon_id"),
    (
        "ref_key:pendidikan_id",
        "Ref Key · pendidikan_id",
        "Pendidikan Terakhir (Short)",
        "ref_pendidikan_terakhir",
        "pendidikan_id",
    ),
    ("ref_key:unit_kerja_id", "Ref Key · unit_kerja_id", "Unit Kerja", "ref_unit_kerja", "unit_kerja_id"),
    (
        "ref_key:rumpun_id",
        "Ref Key · rumpun_id",
        "Rumpun Pdd Terakhir",
        "ref_rumpun_pendidikan",
        "rumpun_id",
    ),
)

_LOCATION_BY_KEY = {key: (label, field) for key, label, field in LOCATION_REFERENCE_COLUMNS}
_REF_KEY_BY_KEY = {
    key: (label, source_col, ref_table, id_col)
    for key, label, source_col, ref_table, id_col in REF_KEY_DEFINITIONS
}


def _excel_safe_value(value: Any) -> Any:
    if value is None:
        return None
    if isinstance(value, (bytes, bytearray, memoryview)):
        value = bytes(value).decode("utf-8", errors="replace")
    else:
        try:
            if bool(pd.isna(value)):
                return None
        except (TypeError, ValueError):
            pass
    if isinstance(value, float) and not math.isfinite(value):
        return None
    if isinstance(value, datetime) and value.tzinfo is not None:
        return value.replace(tzinfo=None)
    if isinstance(value, str):
        cleaned = ILLEGAL_CHARACTERS_RE.sub("", value)
        if cleaned.startswith(("=", "+", "-", "@", "\t", "\r")):
            return f"'{cleaned}"
        return cleaned
    return value


def _build_column_catalog(source: pd.DataFrame) -> list[dict[str, Any]]:
    columns: list[dict[str, Any]] = [
        {
            "key": f"src:{column}",
            "label": str(column),
            "group": "source",
            "source_table": "fetch_pbnopen",
            "default_selected": True,
        }
        for column in source.columns
    ]
    for key, label, _ in LOCATION_REFERENCE_COLUMNS:
        columns.append(
            {
                "key": key,
                "label": label,
                "group": "location",
                "source_table": "ref_abk_unit",
                "default_selected": False,
            }
        )
    for key, label, _, ref_table, _ in REF_KEY_DEFINITIONS:
        columns.append(
            {
                "key": key,
                "label": label,
                "group": "ref_keys",
                "source_table": ref_table,
                "default_selected": False,
            }
        )
    return columns


def get_download_columns(
    filters: PbnDashboardFilters,
    db: Session | None = None,
) -> dict[str, Any]:
    original_source = pbn_dashboard_repository.load_pbnopen_source()
    filtered = pbn_dashboard_service._filter_dashboard_data(
        original_source,
        filters,
        "fetch_pbnopen",
        db=db,
    )
    return {
        "dataset_id": "pbncleaner.fetch_pbnopen",
        "sheet_name": filtered.sheet_name,
        "total_rows": int(len(filtered.source)),
        "unfiltered_rows": int(len(original_source)),
        "columns": _build_column_catalog(original_source),
    }


def _find_column_by_normalized_name(
    source: pd.DataFrame,
    normalized_target: str,
) -> str | None:
    return next(
        (
            col
            for col in source.columns
            if pbn_dashboard_service._normalize_column_name(col) == normalized_target
        ),
        None,
    )


def _load_reference_id_map(ref_table: str, id_col: str) -> dict[str, Any]:
    statement = text(
        f"SELECT `{id_col}` AS ref_id, `value` AS ref_value FROM `pbncleaner`.`{ref_table}`"
    )
    try:
        with engine.connect() as connection:
            rows = connection.execute(statement).mappings().all()
    except SQLAlchemyError:
        return {}
    mapping: dict[str, Any] = {}
    for row in rows:
        raw_val = row["ref_value"]
        if raw_val is None:
            continue
        label = str(raw_val).strip()
        if label:
            mapping[label.casefold()] = row["ref_id"]
    return mapping


def _resolve_ref_key_value(
    raw_value: Any,
    source_col: str,
    ref_map: dict[str, Any],
) -> Any:
    if raw_value is None or pd.isna(raw_value) or not ref_map:
        return None
    text_val = str(raw_value).strip()
    if not text_val:
        return None
    direct = ref_map.get(text_val.casefold())
    if direct is not None:
        return direct
    if source_col == "Eselon" and text_val.casefold() == "ii.b":
        return ref_map.get("ii.a")
    if source_col == "Unit Kerja":
        normalized = unit_standard_service.normalize_unit_kerja_name(text_val)
        return ref_map.get(normalized.casefold())
    return None


def export_pbnopen_dataset(
    request: PbnDownloadRequest,
    db: Session,
) -> tuple[bytes, str, str]:
    original_source = pbn_dashboard_repository.load_pbnopen_source()
    if request.ignore_filters:
        export_source = original_source
    else:
        filtered = pbn_dashboard_service._filter_dashboard_data(
            original_source,
            request.filters,
            "fetch_pbnopen",
            db=db,
        )
        export_source = filtered.source

    catalog = _build_column_catalog(original_source)
    valid_keys = {item["key"] for item in catalog}
    selected_keys: list[str] = []
    seen_keys: set[str] = set()
    for key in request.columns:
        if key not in valid_keys:
            raise ValueError(f"Unknown export column key: '{key}'.")
        if key not in seen_keys:
            seen_keys.add(key)
            selected_keys.append(key)

    needs_location = any(key in _LOCATION_BY_KEY for key in selected_keys)
    location_by_unit: dict[str, dict[str, Any]] = {}
    unit_kerja_values: list[str] = []
    if needs_location:
        standards = unit_standard_service.list_unit_standards(db)["units"]
        location_by_unit = {
            item["unit_name"].casefold(): item
            for item in standards
        }
        unit_col = _find_column_by_normalized_name(export_source, "unitkerja") or _find_column_by_normalized_name(
            export_source,
            "uniteselonii",
        )
        if unit_col is not None:
            unit_kerja_values = [
                unit_standard_service.normalize_unit_kerja_name(val).casefold()
                for val in export_source[unit_col].tolist()
            ]
        else:
            unit_kerja_values = [""] * len(export_source)

    ref_maps: dict[str, tuple[str | None, dict[str, Any]]] = {}
    for key in selected_keys:
        if key in _REF_KEY_BY_KEY:
            _, source_col, ref_table, id_col = _REF_KEY_BY_KEY[key]
            actual_col = _find_column_by_normalized_name(
                export_source,
                pbn_dashboard_service._normalize_column_name(source_col),
            )
            ref_maps[key] = (actual_col, _load_reference_id_map(ref_table, id_col))

    export_columns: dict[str, list[Any]] = {}
    for key in selected_keys:
        if key.startswith("src:"):
            col_name = key[4:]
            export_columns[col_name] = export_source[col_name].tolist()
        elif key in _LOCATION_BY_KEY:
            label, field_name = _LOCATION_BY_KEY[key]
            export_columns[label] = [
                location_by_unit.get(unit_key, {}).get(field_name)
                if unit_key
                else None
                for unit_key in unit_kerja_values
            ]
        elif key in _REF_KEY_BY_KEY:
            label, source_col, _, _ = _REF_KEY_BY_KEY[key]
            actual_col, ref_map = ref_maps[key]
            if actual_col is None or not ref_map:
                export_columns[label] = [None] * len(export_source)
            else:
                export_columns[label] = [
                    _resolve_ref_key_value(value, source_col, ref_map)
                    for value in export_source[actual_col].tolist()
                ]

    export_df = pd.DataFrame(export_columns)

    if request.format == "csv":
        csv_bytes = export_df.to_csv(index=False).encode("utf-8-sig")
        return csv_bytes, "text/csv; charset=utf-8", "insight-hub-dataset.csv"

    workbook = Workbook(write_only=True)
    output = BytesIO()
    try:
        worksheet = workbook.create_sheet(title="Insight Hub Data")
        header_cells = []
        bold_font = Font(bold=True)
        for col_name in export_df.columns:
            cell = WriteOnlyCell(worksheet, value=_excel_safe_value(str(col_name)))
            cell.font = bold_font
            header_cells.append(cell)
        worksheet.append(header_cells)

        for row_tuple in export_df.itertuples(index=False, name=None):
            worksheet.append([_excel_safe_value(value) for value in row_tuple])

        workbook.save(output)
    finally:
        workbook.close()
    return (
        output.getvalue(),
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "insight-hub-dataset.xlsx",
    )
