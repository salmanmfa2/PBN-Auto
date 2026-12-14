from datetime import datetime, timezone
from io import BytesIO
from pathlib import Path
from typing import Any

import openpyxl
import pandas as pd
from sqlalchemy import select, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.models.unit_standard import UnitStandard

DEFAULT_LOCATION_WORKBOOK = (
    Path(__file__).resolve().parents[2] / "data-source" / "Referensi_lokasi.xlsx"
)
LOCATION_SHEET_NAME = "Ref Lokasi Unit2"
KANWIL_LONG_PREFIX = "Kantor Wilayah Direktorat Jenderal Perbendaharaan Provinsi "
KANWIL_SHORT_PREFIX = "Kanwil DJPb Prov. "
STAFF_ESELON_IDS = frozenset({5, 7, 8, 9, 10})

_STANDARDS_REVISION = 0


def get_standards_revision() -> int:
    """Monotonic token used by derived caches that read the standards table."""

    return _STANDARDS_REVISION


def _mark_standards_changed() -> None:
    global _STANDARDS_REVISION
    _STANDARDS_REVISION += 1
UNIT_ZONA_VALUES: tuple[str, ...] = ("Perintis", "Berkembang", "Mapan", "Strategis")
_UNIT_ZONA_BY_CASEFOLD: dict[str, str] = {v.casefold(): v for v in UNIT_ZONA_VALUES}


def normalize_unit_zona(value: Any) -> str | None:
    if value is None or (isinstance(value, float) and pd.isna(value)):
        return None
    try:
        if bool(pd.isna(value)):
            return None
    except (TypeError, ValueError):
        pass
    text = str(value).strip()
    if not text or text in {"-", "—"}:
        return None
    matched = _UNIT_ZONA_BY_CASEFOLD.get(text.casefold())
    if matched is None:
        raise ValueError(
            f"Invalid Zona value: '{text}'. Allowed values: Perintis, Berkembang, Mapan, Strategis."
        )
    return matched


def normalize_unit_kerja_name(value: Any) -> str:
    if value is None or (isinstance(value, float) and pd.isna(value)):
        return ""
    text = str(value).strip()
    if text.startswith(KANWIL_LONG_PREFIX):
        return f"{KANWIL_SHORT_PREFIX}{text[len(KANWIL_LONG_PREFIX):].strip()}"
    return text


def _clean_text(value: Any) -> str | None:
    if value is None:
        return None
    text = str(value).strip()
    if text.startswith("`"):
        text = text[1:].strip()
    return text or None


def _clean_float(value: Any) -> float | None:
    if value is None:
        return None
    try:
        num = float(value)
        return None if pd.isna(num) else num
    except (TypeError, ValueError):
        return None


def _clean_int_or_none(value: Any) -> int | None:
    if value is None or (isinstance(value, float) and pd.isna(value)):
        return None
    text = str(value).strip()
    if not text:
        return None
    try:
        parsed = int(float(text))
    except (TypeError, ValueError) as exc:
        raise ValueError(f"Invalid integer value for standard: '{text}'") from exc
    if parsed < 0:
        raise ValueError("Standard value cannot be negative.")
    return parsed


def _serialize_unit(row: UnitStandard) -> dict[str, Any]:
    return {
        "id": row.id,
        "unit_name": row.unit_name,
        "kode_unit": row.kode_unit,
        "nomenklatur": row.nomenklatur,
        "unit_type": row.unit_type,
        "kelas": row.kelas,
        "provinsi": row.provinsi,
        "region": row.region,
        "latitude": row.latitude,
        "longitude": row.longitude,
        "total_standard": row.total_standard,
        "staff_standard": row.staff_standard,
        "zona": row.zona,
        "is_active": bool(row.is_active),
        "updated_by": row.updated_by,
        "updated_at": row.updated_at,
    }


def seed_unit_locations(
    db: Session,
    workbook_path: Path | None = None,
) -> int:
    path = workbook_path or DEFAULT_LOCATION_WORKBOOK
    if not path.exists():
        return 0

    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    try:
        sheet = wb[LOCATION_SHEET_NAME] if LOCATION_SHEET_NAME in wb.sheetnames else wb.active
        rows = list(sheet.iter_rows(values_only=True))
    finally:
        wb.close()

    if len(rows) < 2:
        return 0

    headers = [str(col).strip().casefold() if col is not None else "" for col in rows[0]]
    col_idx = {name: idx for idx, name in enumerate(headers)}
    unit_idx = col_idx.get("unit kerja")
    if unit_idx is None:
        return 0

    existing_by_name = {
        row.unit_name.casefold(): row
        for row in db.scalars(select(UnitStandard)).all()
    }

    touched = 0
    for raw_row in rows[1:]:
        if unit_idx >= len(raw_row):
            continue
        unit_name = normalize_unit_kerja_name(raw_row[unit_idx])
        if not unit_name:
            continue

        def get_cell(col_name: str) -> Any:
            idx = col_idx.get(col_name)
            return raw_row[idx] if idx is not None and idx < len(raw_row) else None

        kode_unit = _clean_text(get_cell("kode unit"))
        unit_type = _clean_text(get_cell("unit"))
        kelas = _clean_text(get_cell("kelas"))
        nomenklatur = _clean_text(get_cell("nomenklatur (a to z)"))
        provinsi = _clean_text(get_cell("provinsi"))
        region = _clean_text(get_cell("region"))
        latitude = _clean_float(get_cell("latitude"))
        longitude = _clean_float(get_cell("longitude"))

        existing = existing_by_name.get(unit_name.casefold())
        if existing is None:
            record = UnitStandard(
                unit_name=unit_name,
                kode_unit=kode_unit,
                nomenklatur=nomenklatur,
                unit_type=unit_type,
                kelas=kelas,
                provinsi=provinsi,
                region=region,
                latitude=latitude,
                longitude=longitude,
            )
            db.add(record)
            existing_by_name[unit_name.casefold()] = record
            touched += 1
        else:
            changed = False
            for attr, val in (
                ("kode_unit", kode_unit),
                ("nomenklatur", nomenklatur),
                ("unit_type", unit_type),
                ("kelas", kelas),
                ("provinsi", provinsi),
                ("region", region),
                ("latitude", latitude),
                ("longitude", longitude),
            ):
                if val is not None and getattr(existing, attr) != val:
                    setattr(existing, attr, val)
                    changed = True
            if changed:
                touched += 1

    if touched > 0:
        db.commit()
        _mark_standards_changed()
    return touched


def ensure_unit_locations_seeded(db: Session) -> None:
    has_any = db.scalar(select(UnitStandard.id).limit(1))
    if has_any is None:
        seed_unit_locations(db)


def list_unit_standards(db: Session) -> dict[str, Any]:
    ensure_unit_locations_seeded(db)
    rows = db.scalars(select(UnitStandard).order_by(UnitStandard.id.asc())).all()
    items = [_serialize_unit(row) for row in rows]
    configured = sum(
        1
        for row in rows
        if row.total_standard is not None or row.staff_standard is not None
    )
    return {
        "units": items,
        "total_units": len(items),
        "configured_units": configured,
    }


def bulk_update_unit_standards(
    db: Session,
    items: list[dict[str, Any]],
    username: str,
) -> dict[str, Any]:
    ensure_unit_locations_seeded(db)
    by_id = {
        row.id: row
        for row in db.scalars(select(UnitStandard)).all()
    }
    now = datetime.now(timezone.utc)
    for item in items:
        row = by_id.get(item["id"])
        if row is None:
            raise ValueError(f"Unit standard ID {item['id']} not found.")
        if "total_standard" in item:
            row.total_standard = item["total_standard"]
        if "staff_standard" in item:
            row.staff_standard = item["staff_standard"]
        if "zona" in item:
            row.zona = normalize_unit_zona(item["zona"])
        row.updated_by = username
        row.updated_at = now
    db.commit()
    _mark_standards_changed()
    return list_unit_standards(db)


def set_unit_active(
    db: Session,
    unit_id: int,
    is_active: bool,
    username: str,
) -> dict[str, Any]:
    ensure_unit_locations_seeded(db)
    row = db.get(UnitStandard, unit_id)
    if row is None:
        raise ValueError(f"Unit standard ID {unit_id} not found.")

    row.is_active = bool(is_active)
    row.updated_by = username
    row.updated_at = datetime.now(timezone.utc)

    # Sync is_active to pbncleaner.ref_unit_kerja (handling both short and full Kanwil names)
    candidate_names = [row.unit_name]
    if row.unit_name.startswith(KANWIL_SHORT_PREFIX):
        province = row.unit_name[len(KANWIL_SHORT_PREFIX):].strip()
        candidate_names.append(f"{KANWIL_LONG_PREFIX}{province}")

    try:
        for candidate in candidate_names:
            db.execute(
                text(
                    "UPDATE pbncleaner.ref_unit_kerja "
                    "SET is_active = :is_active "
                    "WHERE LOWER(TRIM(value)) = LOWER(:unit_name)"
                ),
                {"is_active": bool(is_active), "unit_name": candidate.strip()},
            )
    except SQLAlchemyError:
        # Gracefully skip if pbncleaner.ref_unit_kerja or its is_active column is absent (e.g. unit test SQLite)
        pass

    db.commit()
    db.refresh(row)
    _mark_standards_changed()
    return _serialize_unit(row)


def export_unit_standards_template(db: Session) -> BytesIO:
    data = list_unit_standards(db)
    export_rows = [
        {
            "Unit Kerja": unit["unit_name"],
            "Kode Unit": unit["kode_unit"] or "",
            "Tipe Unit": unit["unit_type"] or "",
            "Kelas": unit["kelas"] or "",
            "Provinsi": unit["provinsi"] or "",
            "Region": unit["region"] or "",
            "Total Standard": unit["total_standard"],
            "Staff Standard (Es. 5,7,8,9,10)": unit["staff_standard"],
            "Zona": unit["zona"] or "",
        }
        for unit in data["units"]
    ]
    df = pd.DataFrame(export_rows)
    output = BytesIO()
    with pd.ExcelWriter(output, engine="openpyxl") as writer:
        df.to_excel(writer, index=False, sheet_name="Standar ABK")
    output.seek(0)
    return output


def import_unit_standards_file(
    db: Session,
    file_bytes: bytes,
    filename: str,
    username: str,
) -> dict[str, Any]:
    ensure_unit_locations_seeded(db)
    lowered = filename.casefold()
    if lowered.endswith(".csv"):
        df = pd.read_csv(BytesIO(file_bytes), dtype=str, keep_default_na=False)
    elif lowered.endswith((".xlsx", ".xls")):
        df = pd.read_excel(BytesIO(file_bytes), dtype=str, keep_default_na=False)
    else:
        raise ValueError("Unsupported file format. Please upload .xlsx, .xls, or .csv.")

    normalized_cols = {
        "".join(ch for ch in str(col).casefold() if ch.isalnum()): col
        for col in df.columns
    }
    unit_col = normalized_cols.get("unitkerja") or normalized_cols.get("unitname")
    total_col = normalized_cols.get("totalstandard") or normalized_cols.get("standartotal")
    staff_col = (
        normalized_cols.get("staffstandardes578910")
        or normalized_cols.get("staffstandard")
        or normalized_cols.get("standarstaf")
        or normalized_cols.get("standarpelaksana")
    )
    zona_col = normalized_cols.get("zona") or normalized_cols.get("zonaunit")
    if unit_col is None or (total_col is None and staff_col is None and zona_col is None):
        raise ValueError(
            "File must contain 'Unit Kerja' and at least one of 'Total Standard', 'Staff Standard', or 'Zona'."
        )

    existing_by_name = {
        row.unit_name.casefold(): row
        for row in db.scalars(select(UnitStandard)).all()
    }
    now = datetime.now(timezone.utc)
    updated_count = 0
    created_count = 0
    skipped_rows = 0

    for _, row in df.iterrows():
        unit_name = normalize_unit_kerja_name(row[unit_col])
        if not unit_name:
            skipped_rows += 1
            continue
        total_val = _clean_int_or_none(row[total_col]) if total_col else None
        staff_val = _clean_int_or_none(row[staff_col]) if staff_col else None
        zona_val = normalize_unit_zona(row[zona_col]) if zona_col else None

        existing = existing_by_name.get(unit_name.casefold())
        if existing is None:
            record = UnitStandard(
                unit_name=unit_name,
                total_standard=total_val,
                staff_standard=staff_val,
                zona=zona_val,
                updated_by=username,
                updated_at=now,
            )
            db.add(record)
            existing_by_name[unit_name.casefold()] = record
            created_count += 1
        else:
            if total_col is not None:
                existing.total_standard = total_val
            if staff_col is not None:
                existing.staff_standard = staff_val
            if zona_col is not None:
                existing.zona = zona_val
            existing.updated_by = username
            existing.updated_at = now
            updated_count += 1

    db.commit()
    _mark_standards_changed()
    result = list_unit_standards(db)
    return {
        "updated_count": updated_count,
        "created_count": created_count,
        "skipped_rows": skipped_rows,
        "units": result["units"],
    }
