"""Transactional version management, activation, rollback, and audit logging."""

from datetime import datetime, timezone
import json
from typing import Any

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.template_version import TemplateVersion, TemplateVersionAuditLog
from app.schemas.template_studio import (
    DetectedPlaceholderItem,
    TemplateAuditLogItem,
    TemplateInspectionResponse,
    TemplateSlotDetailResponse,
    TemplateSlotListResponse,
    TemplateSlotSummary,
    TemplateStructuralCheck,
    TemplateVersionActionResponse,
    TemplateVersionCreateResponse,
    TemplateVersionDeleteResponse,
    TemplateVersionDetail,
    TemplateVersionSummary,
)
from app.services.template_studio.inspector import inspect_template_bytes
from app.services.template_studio.registry import (
    TemplateSlotSpec,
    get_slot_spec,
    list_slot_specs,
)
from app.services.template_studio.storage import (
    delete_template_file,
    is_storage_configured,
    read_template_file,
    resolve_template_storage_path,
    write_template_bytes,
)


class TemplateNotFoundError(LookupError):
    """Raised when a template slot, version, or stored file cannot be found."""


class TemplateConflictError(ValueError):
    """Raised on conflicting template state transitions (e.g. deleting active version)."""


class TemplateValidationError(ValueError):
    """Raised when a template fails structural or placeholder validation."""

    def __init__(
        self,
        message: str,
        *,
        inspection: TemplateInspectionResponse | None = None,
    ) -> None:
        super().__init__(message)
        self.inspection = inspection


def _utcnow_naive() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _require_slot_spec(slot_key: str) -> TemplateSlotSpec:
    try:
        return get_slot_spec(slot_key)
    except KeyError as exc:
        raise TemplateNotFoundError(str(exc).strip("'\"")) from exc


def _parse_json_list(raw: str | None) -> list[Any]:
    if not raw:
        return []
    try:
        parsed = json.loads(raw)
        return parsed if isinstance(parsed, list) else []
    except json.JSONDecodeError:
        return []


def _parse_json_dict(raw: str | None) -> dict[str, Any]:
    if not raw:
        return {}
    try:
        parsed = json.loads(raw)
        return parsed if isinstance(parsed, dict) else {}
    except json.JSONDecodeError:
        return {}


def _version_to_summary(row: TemplateVersion) -> TemplateVersionSummary:
    return TemplateVersionSummary.model_validate(row)


def _version_to_detail(row: TemplateVersion) -> TemplateVersionDetail:
    summary = _version_to_summary(row)
    detected = [
        DetectedPlaceholderItem.model_validate(item)
        for item in _parse_json_list(row.detected_placeholders_json)
    ]
    report = _parse_json_dict(row.validation_report_json)
    structural_checks = [
        TemplateStructuralCheck.model_validate(item)
        for item in report.get("structural_checks", [])
        if isinstance(item, dict)
    ]
    warnings = [str(item) for item in report.get("warnings", [])]
    errors = [str(item) for item in report.get("errors", [])]
    return TemplateVersionDetail(
        **summary.model_dump(),
        detected_placeholders=detected,
        structural_checks=structural_checks,
        warnings=warnings,
        errors=errors,
    )


def _audit_to_item(row: TemplateVersionAuditLog) -> TemplateAuditLogItem:
    return TemplateAuditLogItem.model_validate(row)


def _build_slot_summary(
    spec: TemplateSlotSpec,
    *,
    active_version: TemplateVersion | None,
    version_count: int,
) -> TemplateSlotSummary:
    return TemplateSlotSummary(
        slot_key=spec.slot_key,
        display_name=spec.display_name,
        module=spec.module,
        file_format=spec.file_format,
        default_filename=spec.default_filename,
        active_source="custom" if active_version is not None else "bundled_default",
        active_version=_version_to_summary(active_version) if active_version else None,
        version_count=version_count,
        contract=spec.to_contract_schema(),
    )


def _load_slot_summary(db: Session, spec: TemplateSlotSpec) -> TemplateSlotSummary:
    version_count = (
        db.query(func.count(TemplateVersion.id))
        .filter(
            TemplateVersion.slot_key == spec.slot_key,
            TemplateVersion.is_deleted.is_(False),
        )
        .scalar()
        or 0
    )
    active_version = (
        db.query(TemplateVersion)
        .filter(
            TemplateVersion.slot_key == spec.slot_key,
            TemplateVersion.is_active.is_(True),
            TemplateVersion.is_deleted.is_(False),
        )
        .order_by(TemplateVersion.version_number.desc())
        .first()
    )
    return _build_slot_summary(
        spec,
        active_version=active_version,
        version_count=int(version_count),
    )


def list_slots(db: Session) -> TemplateSlotListResponse:
    counts_rows = (
        db.query(TemplateVersion.slot_key, func.count(TemplateVersion.id))
        .filter(TemplateVersion.is_deleted.is_(False))
        .group_by(TemplateVersion.slot_key)
        .all()
    )
    counts_by_slot = {slot_key: int(count) for slot_key, count in counts_rows}

    active_rows = (
        db.query(TemplateVersion)
        .filter(
            TemplateVersion.is_active.is_(True),
            TemplateVersion.is_deleted.is_(False),
        )
        .order_by(TemplateVersion.version_number.desc())
        .all()
    )
    active_by_slot: dict[str, TemplateVersion] = {}
    for row in active_rows:
        active_by_slot.setdefault(row.slot_key, row)

    slots = [
        _build_slot_summary(
            spec,
            active_version=active_by_slot.get(spec.slot_key),
            version_count=counts_by_slot.get(spec.slot_key, 0),
        )
        for spec in list_slot_specs()
    ]
    return TemplateSlotListResponse(
        storage_configured=is_storage_configured(),
        slots=slots,
    )


def get_slot_detail(
    db: Session,
    slot_key: str,
    *,
    audit_limit: int = 100,
) -> TemplateSlotDetailResponse:
    spec = _require_slot_spec(slot_key)
    versions = (
        db.query(TemplateVersion)
        .filter(
            TemplateVersion.slot_key == spec.slot_key,
            TemplateVersion.is_deleted.is_(False),
        )
        .order_by(TemplateVersion.version_number.desc())
        .all()
    )
    active_version = next((item for item in versions if item.is_active), None)
    slot_summary = _build_slot_summary(
        spec,
        active_version=active_version,
        version_count=len(versions),
    )
    audit_rows = (
        db.query(TemplateVersionAuditLog)
        .filter(TemplateVersionAuditLog.slot_key == spec.slot_key)
        .order_by(TemplateVersionAuditLog.created_at.desc(), TemplateVersionAuditLog.id.desc())
        .limit(max(1, min(audit_limit, 500)))
        .all()
    )
    return TemplateSlotDetailResponse(
        slot=slot_summary,
        versions=[_version_to_detail(item) for item in versions],
        audit_logs=[_audit_to_item(item) for item in audit_rows],
    )


def _deactivate_slot_versions(db: Session, slot_key: str) -> TemplateVersion | None:
    active_rows = (
        db.query(TemplateVersion)
        .filter(
            TemplateVersion.slot_key == slot_key,
            TemplateVersion.is_active.is_(True),
        )
        .all()
    )
    previous_active = active_rows[0] if active_rows else None
    for row in active_rows:
        row.is_active = False
        row.active_slot_key = None
    if active_rows:
        db.flush()
    return previous_active


def upload_template_version(
    db: Session,
    *,
    slot_key: str,
    filename: str,
    content: bytes,
    notes: str | None = None,
    activate: bool = False,
    confirm_warnings: bool = False,
    actor_user: str | None = None,
) -> TemplateVersionCreateResponse:
    spec = _require_slot_spec(slot_key)
    inspection = inspect_template_bytes(spec.slot_key, filename, content)

    if inspection.validation_status == "invalid":
        summary = "; ".join(inspection.errors) or "Template failed validation."
        raise TemplateValidationError(
            f"Template failed validation for slot '{spec.slot_key}': {summary}",
            inspection=inspection,
        )

    if activate and inspection.validation_status == "warning" and not confirm_warnings:
        raise TemplateConflictError(
            "Template passed with warnings. Set confirm_warnings=true to activate it."
        )

    # Compute next version_number across ALL rows (including is_deleted=1)
    # so soft-deletes never collide with uq_template_versions_slot_version.
    max_version = (
        db.query(func.coalesce(func.max(TemplateVersion.version_number), 0))
        .filter(TemplateVersion.slot_key == spec.slot_key)
        .scalar()
    )
    next_version = int(max_version or 0) + 1

    # Ignore soft-deleted rows when checking SHA-256 duplicates.
    duplicate_row = (
        db.query(TemplateVersion.version_number)
        .filter(
            TemplateVersion.slot_key == spec.slot_key,
            TemplateVersion.sha256 == inspection.sha256,
            TemplateVersion.is_deleted.is_(False),
        )
        .order_by(TemplateVersion.version_number.desc())
        .first()
    )
    duplicate_of_version = int(duplicate_row[0]) if duplicate_row is not None else None

    stored_path = write_template_bytes(
        slot_key=spec.slot_key,
        version_number=next_version,
        sha256=inspection.sha256,
        content=content,
        file_format=spec.file_format,
    )

    normalized_notes = notes.strip() if isinstance(notes, str) else None
    if normalized_notes == "":
        normalized_notes = None

    detected_json = json.dumps(
        [item.model_dump() for item in inspection.detected_placeholders],
        ensure_ascii=False,
    )
    report_json = json.dumps(
        {
            "structural_checks": [
                item.model_dump() for item in inspection.structural_checks
            ],
            "warnings": inspection.warnings,
            "errors": inspection.errors,
            "missing_required_placeholders": inspection.missing_required_placeholders,
            "missing_optional_placeholders": inspection.missing_optional_placeholders,
            "missing_required_shape_ids": inspection.missing_required_shape_ids,
        },
        ensure_ascii=False,
    )

    try:
        if activate:
            _deactivate_slot_versions(db, spec.slot_key)

        activated_at = _utcnow_naive() if activate else None
        version = TemplateVersion(
            slot_key=spec.slot_key,
            version_number=next_version,
            original_filename=inspection.original_filename[:255],
            stored_path=stored_path,
            file_size_bytes=inspection.file_size_bytes,
            sha256=inspection.sha256,
            detected_placeholders_json=detected_json,
            validation_report_json=report_json,
            validation_status=inspection.validation_status,
            is_active=activate,
            active_slot_key=spec.slot_key if activate else None,
            notes=normalized_notes,
            uploaded_by=actor_user,
            activated_by=actor_user if activate else None,
            activated_at=activated_at,
            is_deleted=False,
        )
        db.add(version)
        db.flush()

        db.add(
            TemplateVersionAuditLog(
                slot_key=spec.slot_key,
                version_id=version.id,
                action="upload",
                actor_user=actor_user,
                detail=(
                    f"Uploaded v{version.version_number} ({version.original_filename}, "
                    f"status={version.validation_status})."
                ),
            )
        )
        if activate:
            db.add(
                TemplateVersionAuditLog(
                    slot_key=spec.slot_key,
                    version_id=version.id,
                    action="activate",
                    actor_user=actor_user,
                    detail=f"Activated v{version.version_number} on upload.",
                )
            )
        db.commit()
        db.refresh(version)
    except Exception:
        db.rollback()
        delete_template_file(stored_path)
        raise

    return TemplateVersionCreateResponse(
        version=_version_to_detail(version),
        inspection=inspection,
        duplicate_of_version=duplicate_of_version,
    )


def activate_template_version(
    db: Session,
    *,
    slot_key: str,
    version_id: int,
    confirm_warnings: bool = False,
    actor_user: str | None = None,
) -> TemplateVersionActionResponse:
    spec = _require_slot_spec(slot_key)
    version = (
        db.query(TemplateVersion)
        .filter(
            TemplateVersion.id == version_id,
            TemplateVersion.slot_key == spec.slot_key,
            TemplateVersion.is_deleted.is_(False),
        )
        .first()
    )
    if version is None:
        raise TemplateNotFoundError(
            f"Template version {version_id} was not found for slot '{spec.slot_key}'."
        )

    if version.validation_status == "invalid":
        raise TemplateValidationError(
            f"Template version v{version.version_number} is invalid and cannot be activated."
        )
    if version.validation_status == "warning" and not confirm_warnings:
        raise TemplateConflictError(
            f"Template version v{version.version_number} has validation warnings. "
            "Set confirm_warnings=true to activate it."
        )

    try:
        stored_file = resolve_template_storage_path(version.stored_path)
    except ValueError as exc:
        raise TemplateNotFoundError(str(exc)) from exc
    if not stored_file.is_file():
        raise TemplateNotFoundError(
            f"Stored file for template version v{version.version_number} is missing on disk."
        )

    previous_active = _deactivate_slot_versions(db, spec.slot_key)
    version.is_active = True
    version.active_slot_key = spec.slot_key
    version.activated_by = actor_user
    version.activated_at = _utcnow_naive()

    detail = (
        f"Activated v{version.version_number} ({version.original_filename})"
        + (
            f" replacing v{previous_active.version_number}."
            if previous_active is not None and previous_active.id != version.id
            else "."
        )
    )
    db.add(
        TemplateVersionAuditLog(
            slot_key=spec.slot_key,
            version_id=version.id,
            action="activate",
            actor_user=actor_user,
            detail=detail,
        )
    )
    db.commit()
    db.refresh(version)

    return TemplateVersionActionResponse(
        slot=_load_slot_summary(db, spec),
        version=_version_to_detail(version),
    )


def reset_slot_to_default(
    db: Session,
    *,
    slot_key: str,
    reason: str | None = None,
    actor_user: str | None = None,
) -> TemplateSlotDetailResponse:
    spec = _require_slot_spec(slot_key)
    previous_active = _deactivate_slot_versions(db, spec.slot_key)
    normalized_reason = reason.strip() if isinstance(reason, str) else None
    detail = normalized_reason or (
        f"Reset slot '{spec.slot_key}' to bundled default"
        + (
            f" (deactivated v{previous_active.version_number})."
            if previous_active is not None
            else "."
        )
    )
    db.add(
        TemplateVersionAuditLog(
            slot_key=spec.slot_key,
            version_id=previous_active.id if previous_active is not None else None,
            action="reset_default",
            actor_user=actor_user,
            detail=detail,
        )
    )
    db.commit()
    return get_slot_detail(db, spec.slot_key)


def soft_delete_template_version(
    db: Session,
    *,
    slot_key: str,
    version_id: int,
    actor_user: str | None = None,
) -> TemplateVersionDeleteResponse:
    spec = _require_slot_spec(slot_key)
    version = (
        db.query(TemplateVersion)
        .filter(
            TemplateVersion.id == version_id,
            TemplateVersion.slot_key == spec.slot_key,
            TemplateVersion.is_deleted.is_(False),
        )
        .first()
    )
    if version is None:
        raise TemplateNotFoundError(
            f"Template version {version_id} was not found for slot '{spec.slot_key}'."
        )
    if version.is_active:
        raise TemplateConflictError(
            "Cannot delete the currently active template version. "
            "Activate another version or reset to default first."
        )

    stored_path = version.stored_path
    version.is_deleted = True
    version.is_active = False
    version.active_slot_key = None

    db.add(
        TemplateVersionAuditLog(
            slot_key=spec.slot_key,
            version_id=version.id,
            action="delete",
            actor_user=actor_user,
            detail=(
                f"Soft-deleted v{version.version_number} ({version.original_filename})."
            ),
        )
    )
    db.commit()
    delete_template_file(stored_path)

    return TemplateVersionDeleteResponse(deleted=True, version_id=version.id)


def get_version_download(
    db: Session,
    *,
    slot_key: str,
    version_id: int,
) -> tuple[bytes, str, str]:
    spec = _require_slot_spec(slot_key)
    version = (
        db.query(TemplateVersion)
        .filter(
            TemplateVersion.id == version_id,
            TemplateVersion.slot_key == spec.slot_key,
            TemplateVersion.is_deleted.is_(False),
        )
        .first()
    )
    if version is None:
        raise TemplateNotFoundError(
            f"Template version {version_id} was not found for slot '{spec.slot_key}'."
        )
    try:
        content = read_template_file(version.stored_path)
    except (FileNotFoundError, ValueError) as exc:
        raise TemplateNotFoundError(
            f"Stored file for template version v{version.version_number} is missing on disk."
        ) from exc
    return content, version.original_filename, spec.file_format


def get_default_download(slot_key: str) -> tuple[bytes, str, str]:
    spec = _require_slot_spec(slot_key)
    default_path = spec.bundled_default_path
    if not default_path.is_file():
        raise TemplateNotFoundError(
            f"Bundled default template not found for slot '{spec.slot_key}'."
        )
    return default_path.read_bytes(), spec.default_filename, spec.file_format
