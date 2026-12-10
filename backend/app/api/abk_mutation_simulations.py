from typing import Literal

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.api.insights_beta import _forbid_visitor_restricted_insight_data
from app.api.menu_access import require_menu_access
from app.history_db import get_history_db
from app.models.auth import User
from app.schemas.abk_mutation_simulation import (
    AbkMutationEmployeeLookupResponse,
    AbkMutationImportResponse,
    AbkMutationSimulationBulkItemsCreate,
    AbkMutationSimulationCreate,
    AbkMutationSimulationDetailResponse,
    AbkMutationSimulationItemCreate,
    AbkMutationSimulationListResponse,
    AbkMutationSimulationSummary,
    AbkMutationSimulationUpdate,
)
from app.services import abk_mutation_simulation_service


router = APIRouter(
    prefix="/insights/pbn/database/abk-simulations",
    tags=["abk-mutation-simulations"],
    dependencies=[
        Depends(require_menu_access("insights-beta", "edit")),
        Depends(_forbid_visitor_restricted_insight_data),
    ],
)


@router.get("", response_model=AbkMutationSimulationListResponse)
def list_simulations_endpoint(db: Session = Depends(get_history_db)):
    return abk_mutation_simulation_service.list_simulations(db)


@router.post("", response_model=AbkMutationSimulationSummary)
def create_simulation_endpoint(
    payload: AbkMutationSimulationCreate,
    db: Session = Depends(get_history_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return abk_mutation_simulation_service.create_simulation(
            db,
            payload.name,
            payload.description,
            current_user.user,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.get("/template")
def download_simulation_template_endpoint(db: Session = Depends(get_history_db)):
    output = abk_mutation_simulation_service.export_import_template(db)
    headers = {
        "Content-Disposition": 'attachment; filename="template_simulasi_mutasi.xlsx"'
    }
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers=headers,
    )


@router.get("/employee-lookup", response_model=AbkMutationEmployeeLookupResponse)
def search_simulation_employees_endpoint(
    q: str = Query(default="", min_length=0, max_length=120),
    limit: int = Query(default=30, ge=1, le=50),
):
    try:
        return abk_mutation_simulation_service.search_employees(q, limit=limit)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/{simulation_id}", response_model=AbkMutationSimulationDetailResponse)
def get_simulation_detail_endpoint(
    simulation_id: int,
    db: Session = Depends(get_history_db),
):
    try:
        return abk_mutation_simulation_service.get_simulation_detail(db, simulation_id)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.patch("/{simulation_id}", response_model=AbkMutationSimulationSummary)
def update_simulation_endpoint(
    simulation_id: int,
    payload: AbkMutationSimulationUpdate,
    db: Session = Depends(get_history_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return abk_mutation_simulation_service.update_simulation(
            db,
            simulation_id,
            payload.name,
            payload.description,
            current_user.user,
        )
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.delete("/{simulation_id}", status_code=204)
def delete_simulation_endpoint(
    simulation_id: int,
    db: Session = Depends(get_history_db),
):
    try:
        abk_mutation_simulation_service.delete_simulation(db, simulation_id)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/{simulation_id}/finalize", response_model=AbkMutationSimulationDetailResponse)
def finalize_simulation_endpoint(
    simulation_id: int,
    db: Session = Depends(get_history_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return abk_mutation_simulation_service.finalize_simulation(
            db,
            simulation_id,
            current_user.user,
        )
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post("/{simulation_id}/revert", response_model=AbkMutationSimulationDetailResponse)
def revert_simulation_endpoint(
    simulation_id: int,
    db: Session = Depends(get_history_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return abk_mutation_simulation_service.revert_simulation_to_finalized(
            db,
            simulation_id,
            current_user.user,
        )
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post("/{simulation_id}/items", response_model=AbkMutationSimulationDetailResponse)
def upsert_simulation_item_endpoint(
    simulation_id: int,
    payload: AbkMutationSimulationItemCreate,
    db: Session = Depends(get_history_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return abk_mutation_simulation_service.upsert_simulation_item(
            db,
            simulation_id,
            payload.nip,
            payload.target_unit_id,
            payload.target_unit_name,
            payload.notes,
            current_user.user,
        )
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post(
    "/{simulation_id}/items/bulk",
    response_model=AbkMutationSimulationDetailResponse,
)
def bulk_upsert_simulation_items_endpoint(
    simulation_id: int,
    payload: AbkMutationSimulationBulkItemsCreate,
    db: Session = Depends(get_history_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return abk_mutation_simulation_service.bulk_upsert_simulation_items(
            db,
            simulation_id,
            [item.model_dump() for item in payload.items],
            current_user.user,
        )
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.delete(
    "/{simulation_id}/items/{item_id}",
    response_model=AbkMutationSimulationDetailResponse,
)
def delete_simulation_item_endpoint(
    simulation_id: int,
    item_id: int,
    db: Session = Depends(get_history_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return abk_mutation_simulation_service.delete_simulation_item(
            db,
            simulation_id,
            item_id,
            current_user.user,
        )
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post("/{simulation_id}/import", response_model=AbkMutationImportResponse)
async def import_simulation_excel_endpoint(
    simulation_id: int,
    file: UploadFile = File(...),
    mode: Literal["append", "replace"] = Form("append"),
    db: Session = Depends(get_history_db),
    current_user: User = Depends(get_current_user),
):
    content = await file.read()
    try:
        return abk_mutation_simulation_service.import_simulation_excel(
            db,
            simulation_id,
            content,
            file.filename or "simulasi_mutasi.xlsx",
            mode,
            current_user.user,
        )
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
