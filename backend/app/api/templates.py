"""Admin API endpoints for No-Code Template Studio."""

from pathlib import Path
import re

from fastapi import (
    APIRouter,
    Body,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    UploadFile,
)
from fastapi.responses import Response
from pydantic import ValidationError
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.api.auth import (
    get_current_user,
    get_optional_current_user,
    get_super_admin,
)
from app.api.menu_access import require_menu_access
from app.history_db import get_history_db
from app.models.auth import User
from app.schemas.template_studio import (
    TemplateInspectionResponse,
    TemplatePreviewMode,
    TemplatePreviewSummaryResponse,
    TemplateSlotDetailResponse,
    TemplateSlotListResponse,
    TemplateSlotResetRequest,
    TemplateVersionActionResponse,
    TemplateVersionActivateRequest,
    TemplateVersionCreateResponse,
    TemplateVersionDeleteResponse,
    TemplateVersionUploadInput,
)
from app.services import menu_access_service
from app.services.template_studio import (
    DOCX_MEDIA_TYPE,
    MAX_UPLOAD_SIZE_BYTES,
    PPTX_MEDIA_TYPE,
    TemplateConflictError,
    TemplateNotFoundError,
    TemplateSecurityError,
    TemplateValidationError,
    activate_template_version,
    get_default_download,
    get_slot_detail,
    get_version_download,
    inspect_template_bytes,
    list_slots,
    render_template_preview,
    reset_slot_to_default,
    soft_delete_template_version,
    upload_template_version,
)


router = APIRouter(
    prefix="/api/templates",
    tags=["templates"],
    dependencies=[Depends(require_menu_access("admin", "view"))],
)

_UNSAFE_FILENAME_CHARS_RE = re.compile(r'[\r\n"\\/:*?<>|]+')


def _media_type_for_format(file_format: str) -> str:
    return DOCX_MEDIA_TYPE if file_format == "docx" else PPTX_MEDIA_TYPE


def _safe_download_filename(filename: str, fallback: str) -> str:
    base = Path(filename or fallback).name
    cleaned = _UNSAFE_FILENAME_CHARS_RE.sub("_", base).strip(" .")
    return cleaned or fallback


async def _read_uploaded_template(file: UploadFile) -> tuple[str, bytes]:
    filename = file.filename or ""
    content = await file.read(MAX_UPLOAD_SIZE_BYTES + 1)
    if len(content) > MAX_UPLOAD_SIZE_BYTES:
        raise HTTPException(
            status_code=413,
            detail=(
                "Uploaded template exceeds the maximum allowed size of "
                f"{MAX_UPLOAD_SIZE_BYTES // (1024 * 1024)} MB."
            ),
        )
    return filename, content


def _enforce_admin_edit_for_candidate_upload(
    db: Session,
    user: User | None,
) -> None:
    if user is None:
        raise HTTPException(
            status_code=401,
            detail="Authentication is required to preview an uploaded candidate template.",
        )
    try:
        required_level = menu_access_service.get_required_menu_level(
            db,
            "admin",
            "edit",
        )
    except SQLAlchemyError as exc:
        raise HTTPException(
            status_code=503,
            detail="Could not verify menu access permissions.",
        ) from exc

    if user.auth_level != 4 and (
        user.auth_level == menu_access_service.VISITOR_AUTH_LEVEL
        or user.auth_level < required_level
    ):
        raise HTTPException(
            status_code=403,
            detail="You do not have permission to edit this menu.",
        )


def _raise_for_template_error(exc: Exception) -> None:
    if isinstance(exc, HTTPException):
        raise exc
    if isinstance(exc, (TemplateNotFoundError, KeyError)):
        raise HTTPException(
            status_code=404,
            detail=str(exc).strip("'\""),
        ) from exc
    if isinstance(exc, TemplateConflictError):
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    if isinstance(exc, TemplateSecurityError):
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
    if isinstance(exc, TemplateValidationError):
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    if isinstance(exc, SQLAlchemyError):
        raise HTTPException(
            status_code=503,
            detail="Database unavailable while processing template request.",
        ) from exc
    raise HTTPException(
        status_code=500,
        detail=f"Unexpected template service error: {exc}",
    ) from exc


@router.get("/slots", response_model=TemplateSlotListResponse)
def list_template_slots_endpoint(db: Session = Depends(get_history_db)):
    try:
        return list_slots(db)
    except Exception as exc:
        _raise_for_template_error(exc)


@router.get("/{slot_key}", response_model=TemplateSlotDetailResponse)
def get_template_slot_detail_endpoint(
    slot_key: str,
    db: Session = Depends(get_history_db),
):
    try:
        return get_slot_detail(db, slot_key)
    except Exception as exc:
        _raise_for_template_error(exc)


@router.post(
    "/{slot_key}/inspect",
    response_model=TemplateInspectionResponse,
    dependencies=[Depends(require_menu_access("admin", "edit"))],
)
async def inspect_template_endpoint(
    slot_key: str,
    file: UploadFile = File(...),
    _current_user: User = Depends(get_current_user),
):
    filename, content = await _read_uploaded_template(file)
    try:
        return inspect_template_bytes(slot_key, filename, content)
    except Exception as exc:
        _raise_for_template_error(exc)


@router.post(
    "/{slot_key}/versions",
    response_model=TemplateVersionCreateResponse,
    status_code=201,
    dependencies=[Depends(require_menu_access("admin", "edit"))],
)
async def upload_template_version_endpoint(
    slot_key: str,
    file: UploadFile = File(...),
    notes: str | None = Form(default=None),
    activate: bool = Form(default=False),
    confirm_warnings: bool = Form(default=False),
    db: Session = Depends(get_history_db),
    current_user: User = Depends(get_current_user),
):
    try:
        upload_input = TemplateVersionUploadInput(
            notes=notes,
            activate=activate,
            confirm_warnings=confirm_warnings,
        )
    except ValidationError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    if upload_input.activate and current_user.auth_level not in (3, 4):
        raise HTTPException(
            status_code=403,
            detail="Super Admin privileges are required to activate a template.",
        )

    filename, content = await _read_uploaded_template(file)
    try:
        return upload_template_version(
            db,
            slot_key=slot_key,
            filename=filename,
            content=content,
            notes=upload_input.notes,
            activate=upload_input.activate,
            confirm_warnings=upload_input.confirm_warnings,
            actor_user=current_user.user,
        )
    except Exception as exc:
        _raise_for_template_error(exc)


@router.post(
    "/{slot_key}/versions/{version_id}/activate",
    response_model=TemplateVersionActionResponse,
    dependencies=[Depends(require_menu_access("admin", "edit"))],
)
def activate_template_version_endpoint(
    slot_key: str,
    version_id: int,
    payload: TemplateVersionActivateRequest = Body(
        default_factory=TemplateVersionActivateRequest
    ),
    db: Session = Depends(get_history_db),
    current_user: User = Depends(get_super_admin),
):
    try:
        return activate_template_version(
            db,
            slot_key=slot_key,
            version_id=version_id,
            confirm_warnings=payload.confirm_warnings,
            actor_user=current_user.user,
        )
    except Exception as exc:
        _raise_for_template_error(exc)


@router.post(
    "/{slot_key}/reset-default",
    response_model=TemplateSlotDetailResponse,
    dependencies=[Depends(require_menu_access("admin", "edit"))],
)
def reset_template_slot_endpoint(
    slot_key: str,
    payload: TemplateSlotResetRequest = Body(default_factory=TemplateSlotResetRequest),
    db: Session = Depends(get_history_db),
    current_user: User = Depends(get_super_admin),
):
    try:
        return reset_slot_to_default(
            db,
            slot_key=slot_key,
            reason=payload.reason,
            actor_user=current_user.user,
        )
    except Exception as exc:
        _raise_for_template_error(exc)


@router.get("/{slot_key}/default/download")
def download_default_template_endpoint(slot_key: str):
    try:
        content, filename, file_format = get_default_download(slot_key)
    except Exception as exc:
        _raise_for_template_error(exc)

    safe_name = _safe_download_filename(filename, f"{slot_key}.{file_format}")
    return Response(
        content=content,
        media_type=_media_type_for_format(file_format),
        headers={"Content-Disposition": f'attachment; filename="{safe_name}"'},
    )


@router.get("/{slot_key}/versions/{version_id}/download")
def download_template_version_endpoint(
    slot_key: str,
    version_id: int,
    db: Session = Depends(get_history_db),
):
    try:
        content, filename, file_format = get_version_download(
            db,
            slot_key=slot_key,
            version_id=version_id,
        )
    except Exception as exc:
        _raise_for_template_error(exc)

    safe_name = _safe_download_filename(
        filename,
        f"{slot_key}_v{version_id}.{file_format}",
    )
    return Response(
        content=content,
        media_type=_media_type_for_format(file_format),
        headers={"Content-Disposition": f'attachment; filename="{safe_name}"'},
    )


@router.delete(
    "/{slot_key}/versions/{version_id}",
    response_model=TemplateVersionDeleteResponse,
    dependencies=[Depends(require_menu_access("admin", "edit"))],
)
def delete_template_version_endpoint(
    slot_key: str,
    version_id: int,
    db: Session = Depends(get_history_db),
    current_user: User = Depends(get_super_admin),
):
    try:
        return soft_delete_template_version(
            db,
            slot_key=slot_key,
            version_id=version_id,
            actor_user=current_user.user,
        )
    except Exception as exc:
        _raise_for_template_error(exc)


@router.post("/{slot_key}/preview")
async def preview_template_endpoint(
    slot_key: str,
    file: UploadFile | None = File(default=None),
    version_id: int | None = Form(default=None),
    mode: TemplatePreviewMode = Query(default="download"),
    db: Session = Depends(get_history_db),
    current_user: User | None = Depends(get_optional_current_user),
):
    file_bytes: bytes | None = None
    filename: str | None = None
    if file is not None:
        _enforce_admin_edit_for_candidate_upload(db, current_user)
        filename, file_bytes = await _read_uploaded_template(file)

    try:
        result = render_template_preview(
            slot_key,
            db,
            file_bytes=file_bytes,
            filename=filename,
            version_id=version_id,
        )
    except Exception as exc:
        _raise_for_template_error(exc)

    if mode == "summary":
        return result.to_summary_response()

    safe_name = _safe_download_filename(
        result.download_filename,
        f"preview_{slot_key}.{result.file_format}",
    )
    return Response(
        content=result.rendered_bytes,
        media_type=result.media_type,
        headers={
            "Content-Disposition": f'attachment; filename="{safe_name}"',
            "X-Template-Slot": result.slot_key,
            "X-Template-Source": result.source,
            "X-Template-Validation-Status": result.validation.validation_status,
            "X-Template-Slide-Or-Page-Count": str(result.slide_or_page_count),
        },
    )
