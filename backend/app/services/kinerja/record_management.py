"""Create, edit, and audit period-specific Kinerja records."""

import json
from datetime import datetime, timezone
from decimal import Decimal
from typing import Any

from sqlalchemy import or_, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.models.performance_kinerja import (
    PerformanceKinerjaDataset,
    PerformanceKinerjaRecord,
    PerformanceKinerjaRecordAudit,
)
from app.schemas.performance_kinerja import PerformanceRecordMutationRequest
from .cache import invalidate_period_dashboard_cache
from .common import (
    UNIDENTIFIED,
    _NUMERIC_FIELDS,
    _PENALTY_FIELDS,
    _TEXT_FIELDS,
    _calculate_nkp_perhitungan,
    _default_formula_used,
    _get_nkp_perhitungan_status,
    _normalize_penalty,
    _validate_numeric_range,
    calculate_nkp_akhir,
    get_status,
    normalize_nip,
    validate_period,
)
from .uploads import lookup_employee_record


class PerformanceRecordNotFoundError(LookupError):
    pass


class PerformanceRecordConflictError(RuntimeError):
    pass


_PROFILE_FIELDS = (
    "nama",
    "unit_eselon_ii",
    "unit_eselon_iii",
    "unit_eselon_iv",
    "eselon",
    "unit_kerja_id",
)


def _record_data(record: PerformanceKinerjaRecord) -> dict[str, Any]:
    return {
        "nama": record.nama,
        "nip": record.nip,
        "unit_eselon_ii": record.unit_eselon_ii,
        "unit_eselon_iii": record.unit_eselon_iii,
        "unit_eselon_iv": record.unit_eselon_iv,
        "eselon": record.eselon,
        "unit_kerja_id": record.unit_kerja_id,
        "nhk": record.nhk,
        "npk": record.npk,
        "nhk_kalibrasi": record.nhk_kalibrasi,
        "npk_kalibrasi": record.npk_kalibrasi,
        "nkp_awal": record.nkp_awal,
        "rating_hasil_kerja_awal": record.rating_hasil_kerja_awal,
        "rating_perilaku_kerja_awal": record.rating_perilaku_kerja_awal,
        "predikat_kinerja_awal": record.predikat_kinerja_awal,
        "nilai_hukuman_disiplin": record.nilai_hukuman_disiplin,
        "nilai_dampak_pelanggaran_disiplin": record.nilai_dampak_pelanggaran_disiplin,
        "nilai_dampak_perilaku": record.nilai_dampak_perilaku,
        "nilai_koreksi": record.nilai_koreksi,
        "nko": record.nko,
        "nkp_perhitungan": record.nkp_perhitungan,
        "status_nkp_perhitungan": record.status_nkp_perhitungan,
        "formula_used": record.formula_used,
        "nkp_akhir": record.nkp_akhir,
        "status": get_status(record.nkp_akhir),
        "rating_hasil_kerja": record.rating_hasil_kerja,
        "rating_perilaku_kerja": record.rating_perilaku_kerja,
        "predikat_kinerja": record.predikat_kinerja,
    }


def _json_value(value: object) -> object:
    if isinstance(value, Decimal):
        return str(value)
    return value


def _audit_changes(
    db: Session,
    *,
    dataset: PerformanceKinerjaDataset,
    nip: str,
    action: str,
    old_values: dict[str, Any] | None,
    new_values: dict[str, Any],
    changed_by_user: str,
    changed_by_name: str,
) -> None:
    changes: dict[str, dict[str, object]] = {}
    for field, new_value in new_values.items():
        old_value = old_values.get(field) if old_values is not None else None
        if old_values is not None and old_value == new_value:
            continue
        changes[field] = {
            "old": _json_value(old_value),
            "new": _json_value(new_value),
        }
    if not changes:
        return
    db.add(
        PerformanceKinerjaRecordAudit(
            dataset_id=dataset.id,
            period=dataset.period,
            nip=nip,
            old_nip=(
                str(old_values["nip"])
                if old_values is not None
                and old_values.get("nip") != nip
                else None
            ),
            action=action,
            changes_json=json.dumps(changes, ensure_ascii=False),
            changed_by_user=changed_by_user,
            changed_by_name=changed_by_name,
            changed_at=datetime.now(timezone.utc),
        )
    )


def _prepare_record_values(
    request: PerformanceRecordMutationRequest,
    *,
    nip: str,
    reference_employee: dict[str, Any] | None = None,
) -> dict[str, Any]:
    normalized_nip = normalize_nip(nip)
    if normalized_nip is None:
        raise ValueError("NIP must contain 16 or 18 digits.")

    values = request.model_dump(exclude={"period", "source_mode"})
    values["nip"] = normalized_nip
    if reference_employee is not None:
        values.update({
            field: reference_employee[field]
            for field in _PROFILE_FIELDS
        })

    values["nama"] = str(values.get("nama") or "").strip()
    if not values["nama"]:
        raise ValueError("Nama is required.")
    for field in (
        "unit_eselon_ii",
        "unit_eselon_iii",
        "unit_eselon_iv",
        "eselon",
    ):
        values[field] = str(values.get(field) or "").strip() or UNIDENTIFIED

    for label, column in _NUMERIC_FIELDS.items():
        if column == "nkp_akhir":
            continue
        value = values.get(column)
        if value is not None and not value.is_finite():
            raise ValueError(f"{label} must be a finite number.")
        if label in _PENALTY_FIELDS:
            value, _ = _normalize_penalty(value)
            values[column] = value
        try:
            _validate_numeric_range(
                label,
                value,
                row_number=1,
                nip=normalized_nip,
            )
        except ValueError as exc:
            message = str(exc).replace(f"row 1, NIP {normalized_nip}: ", "")
            raise ValueError(message) from exc

    for column in _TEXT_FIELDS.values():
        raw_value = values.get(column)
        values[column] = str(raw_value).strip() or None if raw_value is not None else None

    formula_used = values["formula_used"]
    values["nkp_perhitungan"] = _calculate_nkp_perhitungan(
        values["nkp_awal"],
        values["nko"],
        formula_used,
    )
    values["status_nkp_perhitungan"] = _get_nkp_perhitungan_status(
        values["nkp_perhitungan"]
    )
    values["nkp_akhir"] = calculate_nkp_akhir(
        values["nkp_awal"],
        values["nko"],
        values["nilai_hukuman_disiplin"],
        values["nilai_dampak_pelanggaran_disiplin"],
        values["nilai_koreksi"],
        formula_used,
    )
    values["status"] = get_status(values["nkp_akhir"])
    return values


def _response_record(record: PerformanceKinerjaRecord) -> dict[str, Any]:
    from .record_data import _performance_record_data

    return _performance_record_data(
        record,
        {
            "unit_eselon_ii": record.unit_eselon_ii,
            "unit_eselon_iii": record.unit_eselon_iii,
            "unit_eselon_iv": record.unit_eselon_iv,
            "eselon": record.eselon,
        },
    )


def lookup_reference_employee_for_period(
    db: Session,
    period: str,
    nip: str,
) -> dict[str, Any]:
    normalized_period = validate_period(period)
    normalized_nip = normalize_nip(nip)
    if normalized_nip is None:
        raise ValueError("NIP must contain 16 or 18 digits.")
    dataset = db.scalar(
        select(PerformanceKinerjaDataset).where(
            PerformanceKinerjaDataset.period == normalized_period
        )
    )
    if dataset is None:
        raise PerformanceRecordNotFoundError(
            f"No performance dataset is stored for {normalized_period}."
        )
    employee = lookup_employee_record(
        normalized_nip,
        dataset.employee_source or "fetch_pbnopen",
    )
    if employee is None:
        raise PerformanceRecordNotFoundError(
            f"NIP {normalized_nip} was not found in employee source '{dataset.employee_source}'."
        )
    return {
        "period": normalized_period,
        "employee_source": dataset.employee_source,
        "nip": normalized_nip,
        **employee,
    }


def create_record(
    db: Session,
    request: PerformanceRecordMutationRequest,
    *,
    changed_by_user: str,
    changed_by_name: str,
) -> dict[str, Any]:
    normalized_period = validate_period(request.period)
    normalized_nip = normalize_nip(request.nip)
    if normalized_nip is None:
        raise ValueError("NIP must contain 16 or 18 digits.")

    dataset = db.scalar(
        select(PerformanceKinerjaDataset)
        .where(PerformanceKinerjaDataset.period == normalized_period)
        .with_for_update()
    )
    if dataset is None:
        raise PerformanceRecordNotFoundError(
            f"No performance dataset is stored for {normalized_period}."
        )
    existing = db.scalar(
        select(PerformanceKinerjaRecord).where(
            PerformanceKinerjaRecord.dataset_id == dataset.id,
            PerformanceKinerjaRecord.nip == normalized_nip,
        )
    )
    if existing is not None:
        raise PerformanceRecordConflictError(
            f"NIP {normalized_nip} already exists in {normalized_period}."
        )

    reference_employee = None
    if request.source_mode == "reference":
        reference_employee = lookup_employee_record(
            normalized_nip,
            dataset.employee_source or "fetch_pbnopen",
        )
        if reference_employee is None:
            raise PerformanceRecordNotFoundError(
                f"NIP {normalized_nip} was not found in employee source "
                f"'{dataset.employee_source}'."
            )
    values = _prepare_record_values(
        request,
        nip=normalized_nip,
        reference_employee=reference_employee,
    )

    try:
        record_values = {
            field: value
            for field, value in values.items()
            if field != "status"
        }
        record = PerformanceKinerjaRecord(
            dataset_id=dataset.id,
            **record_values,
        )
        db.add(record)
        dataset.row_count += 1
        dataset.revision = (dataset.revision or 0) + 1
        _audit_changes(
            db,
            dataset=dataset,
            nip=normalized_nip,
            action="created",
            old_values=None,
            new_values=values,
            changed_by_user=changed_by_user,
            changed_by_name=changed_by_name,
        )
        db.commit()
        db.refresh(record)
    except SQLAlchemyError:
        db.rollback()
        raise

    invalidate_period_dashboard_cache(normalized_period)
    return {
        "period": normalized_period,
        "record": _response_record(record),
        "changed": True,
    }


def update_record(
    db: Session,
    period: str,
    current_nip: str,
    request: PerformanceRecordMutationRequest,
    *,
    changed_by_user: str,
    changed_by_name: str,
) -> dict[str, Any]:
    normalized_period = validate_period(period)
    normalized_current_nip = normalize_nip(current_nip)
    if normalized_current_nip is None:
        raise ValueError("NIP must contain 16 or 18 digits.")
    if validate_period(request.period) != normalized_period:
        raise ValueError("The record period cannot be changed in the edit form.")
    if request.source_mode != "manual":
        raise ValueError("Existing records must be edited as stored period snapshots.")

    dataset = db.scalar(
        select(PerformanceKinerjaDataset)
        .where(PerformanceKinerjaDataset.period == normalized_period)
        .with_for_update()
    )
    if dataset is None:
        raise PerformanceRecordNotFoundError(
            f"No performance dataset is stored for {normalized_period}."
        )
    record = db.scalar(
        select(PerformanceKinerjaRecord)
        .where(
            PerformanceKinerjaRecord.dataset_id == dataset.id,
            PerformanceKinerjaRecord.nip == normalized_current_nip,
        )
        .with_for_update()
    )
    if record is None:
        raise PerformanceRecordNotFoundError(
            f"NIP {normalized_current_nip} was not found in {normalized_period}."
        )

    values = _prepare_record_values(request, nip=request.nip)
    new_nip = values["nip"]
    if new_nip != normalized_current_nip:
        duplicate = db.scalar(
            select(PerformanceKinerjaRecord).where(
                PerformanceKinerjaRecord.dataset_id == dataset.id,
                PerformanceKinerjaRecord.nip == new_nip,
            )
        )
        if duplicate is not None:
            raise PerformanceRecordConflictError(
                f"NIP {new_nip} already exists in {normalized_period}."
            )

    old_values = _record_data(record)
    old_values["nip"] = normalized_current_nip
    new_values = values
    try:
        for field, value in new_values.items():
            if field != "status":
                setattr(record, field, value)
        _audit_changes(
            db,
            dataset=dataset,
            nip=new_nip,
            action="updated",
            old_values=old_values,
            new_values=new_values,
            changed_by_user=changed_by_user,
            changed_by_name=changed_by_name,
        )
        if old_values != new_values:
            dataset.revision = (dataset.revision or 0) + 1
        db.commit()
        db.refresh(record)
    except SQLAlchemyError:
        db.rollback()
        raise

    invalidate_period_dashboard_cache(normalized_period)
    return {
        "period": normalized_period,
        "record": _response_record(record),
        "changed": old_values != new_values,
    }


def _recalculate_period_records(
    db: Session,
    period: str,
    *,
    reset_formulas: bool,
    action: str,
    changed_by_user: str,
    changed_by_name: str,
) -> dict[str, Any]:
    normalized_period = validate_period(period)
    dataset = db.scalar(
        select(PerformanceKinerjaDataset)
        .where(PerformanceKinerjaDataset.period == normalized_period)
        .with_for_update()
    )
    if dataset is None:
        raise PerformanceRecordNotFoundError(
            f"No performance dataset is stored for {normalized_period}."
        )
    records = db.scalars(
        select(PerformanceKinerjaRecord)
        .where(PerformanceKinerjaRecord.dataset_id == dataset.id)
        .with_for_update()
    ).all()
    changed_count = 0
    try:
        for record in records:
            old_values = _record_data(record)
            if reset_formulas or not record.formula_used:
                formula_used = _default_formula_used(
                    record.nkp_awal,
                    record.nko,
                    record.nilai_hukuman_disiplin,
                    record.nilai_dampak_pelanggaran_disiplin,
                    record.nilai_koreksi,
                    record.eselon,
                )
            else:
                formula_used = record.formula_used
            record.formula_used = formula_used
            record.nkp_perhitungan = _calculate_nkp_perhitungan(
                record.nkp_awal,
                record.nko,
                formula_used,
            )
            record.status_nkp_perhitungan = _get_nkp_perhitungan_status(
                record.nkp_perhitungan
            )
            record.nkp_akhir = calculate_nkp_akhir(
                record.nkp_awal,
                record.nko,
                record.nilai_hukuman_disiplin,
                record.nilai_dampak_pelanggaran_disiplin,
                record.nilai_koreksi,
                formula_used,
            )
            new_values = _record_data(record)
            if old_values == new_values:
                continue
            changed_count += 1
            _audit_changes(
                db,
                dataset=dataset,
                nip=record.nip,
                action=action,
                old_values=old_values,
                new_values=new_values,
                changed_by_user=changed_by_user,
                changed_by_name=changed_by_name,
            )
        if changed_count or not reset_formulas:
            dataset.revision = (dataset.revision or 0) + 1
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise

    if changed_count or not reset_formulas:
        invalidate_period_dashboard_cache(normalized_period)
    return {
        "period": normalized_period,
        "record_count": len(records),
        "changed_count": changed_count,
    }


def restore_period_formulas(
    db: Session,
    period: str,
    *,
    changed_by_user: str,
    changed_by_name: str,
) -> dict[str, Any]:
    return _recalculate_period_records(
        db,
        period,
        reset_formulas=True,
        action="formula_reset",
        changed_by_user=changed_by_user,
        changed_by_name=changed_by_name,
    )


def resync_period_calculated_fields(
    db: Session,
    period: str,
    *,
    changed_by_user: str,
    changed_by_name: str,
) -> dict[str, Any]:
    return _recalculate_period_records(
        db,
        period,
        reset_formulas=False,
        action="resync_calculated",
        changed_by_user=changed_by_user,
        changed_by_name=changed_by_name,
    )


def get_record_audit_log(
    db: Session,
    period: str,
    nip: str,
    page: int = 1,
    page_size: int = 50,
) -> dict[str, Any]:
    normalized_period = validate_period(period)
    normalized_nip = normalize_nip(nip)
    if normalized_nip is None:
        raise ValueError("NIP must contain 16 or 18 digits.")
    if page < 1:
        raise ValueError("Page must be greater than or equal to 1.")
    if page_size < 1 or page_size > 200:
        raise ValueError("Page size must be between 1 and 200.")

    related_nips = {normalized_nip}
    entries_by_id: dict[int, PerformanceKinerjaRecordAudit] = {}
    while True:
        matching_entries = db.scalars(
            select(PerformanceKinerjaRecordAudit).where(
                PerformanceKinerjaRecordAudit.period == normalized_period,
                or_(
                    PerformanceKinerjaRecordAudit.nip.in_(related_nips),
                    PerformanceKinerjaRecordAudit.old_nip.in_(related_nips),
                ),
            )
        ).all()
        previous_nips = related_nips.copy()
        for entry in matching_entries:
            entries_by_id[entry.id] = entry
            related_nips.add(entry.nip)
            if entry.old_nip is not None:
                related_nips.add(entry.old_nip)
        if related_nips == previous_nips:
            break
    entries = sorted(
        entries_by_id.values(),
        key=lambda entry: (entry.changed_at, entry.id),
        reverse=True,
    )
    start = (page - 1) * page_size
    entries = entries[start:start + page_size]
    return {
        "records": [
            {
                "id": entry.id,
                "period": entry.period,
                "nip": entry.nip,
                "old_nip": entry.old_nip,
                "action": entry.action,
                "changes": json.loads(entry.changes_json),
                "changed_by_user": entry.changed_by_user,
                "changed_by_name": entry.changed_by_name,
                "changed_at": entry.changed_at,
            }
            for entry in entries
        ]
    }
