from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.api.auth import get_current_user, get_super_admin
from app.api.menu_access import require_menu_access
from app.history_db import get_history_db
from app.models.auth import User
from app.schemas.unit_standard import (
    UnitStandardActiveUpdate,
    UnitStandardBulkUpdateRequest,
    UnitStandardImportResponse,
    UnitStandardItem,
    UnitStandardListResponse,
)
from app.services import unit_standard_service


router = APIRouter(
    prefix="/admin/unit-standards",
    tags=["unit-standards"],
    dependencies=[Depends(require_menu_access("admin", "view"))],
)


@router.get("", response_model=UnitStandardListResponse)
def list_unit_standards_endpoint(db: Session = Depends(get_history_db)):
    return unit_standard_service.list_unit_standards(db)


@router.put(
    "/bulk",
    response_model=UnitStandardListResponse,
    dependencies=[Depends(require_menu_access("admin", "edit"))],
)
def bulk_update_unit_standards_endpoint(
    payload: UnitStandardBulkUpdateRequest,
    db: Session = Depends(get_history_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return unit_standard_service.bulk_update_unit_standards(
            db,
            [item.model_dump(exclude_unset=True) for item in payload.items],
            current_user.user,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.get("/template")
def download_unit_standards_template_endpoint(db: Session = Depends(get_history_db)):
    output = unit_standard_service.export_unit_standards_template(db)
    headers = {
        "Content-Disposition": 'attachment; filename="standar_abk_unit_kerja.xlsx"'
    }
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers=headers,
    )


@router.post(
    "/import",
    response_model=UnitStandardImportResponse,
    dependencies=[Depends(require_menu_access("admin", "edit"))],
)
async def import_unit_standards_endpoint(
    file: UploadFile = File(...),
    db: Session = Depends(get_history_db),
    current_user: User = Depends(get_current_user),
):
    content = await file.read()
    try:
        return unit_standard_service.import_unit_standards_file(
            db,
            content,
            file.filename or "upload.xlsx",
            current_user.user,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.post(
    "/sync-locations",
    response_model=UnitStandardListResponse,
    dependencies=[Depends(require_menu_access("admin", "edit"))],
)
def sync_unit_locations_endpoint(db: Session = Depends(get_history_db)):
    unit_standard_service.seed_unit_locations(db)
    return unit_standard_service.list_unit_standards(db)


@router.patch(
    "/{unit_id}/active",
    response_model=UnitStandardItem,
    dependencies=[Depends(require_menu_access("admin", "edit"))],
)
def set_unit_active_endpoint(
    unit_id: int,
    payload: UnitStandardActiveUpdate,
    db: Session = Depends(get_history_db),
    current_user: User = Depends(get_super_admin),
):
    try:
        return unit_standard_service.set_unit_active(
            db,
            unit_id,
            payload.is_active,
            current_user.user,
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
