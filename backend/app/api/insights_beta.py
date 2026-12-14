import logging

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session

from app.api.auth import get_optional_current_user
from app.api.menu_access import require_menu_access
from app.history_db import get_history_db
from app.models.auth import User
from app.services import menu_access_service
from app.schemas.pbn_dashboard import (
    PbnAbkMapResponse,
    PbnDashboardFilters,
    PbnDashboardPeopleResponse,
    PbnDashboardResponse,
    PbnDashboardRetirementPeopleResponse,
    PbnDashboardRotationPeopleResponse,
    PbnDownloadColumnsResponse,
    PbnDownloadRequest,
)
from app.services.pbn_dashboard_service import (
    build_pbnopen_dashboard,
    get_pbnopen_abk_map,
    get_pbnopen_dashboard_people,
    get_pbnopen_retirement_people,
    get_pbnopen_rotation_people,
)
from app.services.pbn_download_service import (
    export_pbnopen_dataset,
    get_download_columns,
)


logger = logging.getLogger(__name__)

router = APIRouter(
    tags=["insights"],
    dependencies=[Depends(require_menu_access("insights-beta", "view"))],
)


@router.post("/insights/pbn/database/dashboard", response_model=PbnDashboardResponse)
@router.post("/insights-beta/pbn/dashboard", response_model=PbnDashboardResponse, include_in_schema=False)
def get_pbnopen_dashboard(
    filters: PbnDashboardFilters,
    db: Session = Depends(get_history_db),
):
    try:
        return build_pbnopen_dashboard(filters, db=db, use_cache=True)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


def _forbid_visitor_restricted_insight_data(
    user: User | None = Depends(get_optional_current_user),
) -> None:
    if user is not None and user.auth_level == menu_access_service.VISITOR_AUTH_LEVEL:
        raise HTTPException(
            status_code=403,
            detail="Visitor accounts do not have access to this Insight Hub data.",
        )


def _require_download_data_access(
    user: User | None = Depends(get_optional_current_user),
) -> None:
    if user is None or user.auth_level not in (2, 3, 4):
        raise HTTPException(
            status_code=403,
            detail="Download Data is disabled for Guest, Visitor, and Level 1 accounts.",
        )


@router.post(
    "/insights/pbn/database/dashboard/people",
    response_model=PbnDashboardPeopleResponse,
    dependencies=[Depends(_forbid_visitor_restricted_insight_data)],
)
@router.post(
    "/insights-beta/pbn/dashboard/people",
    response_model=PbnDashboardPeopleResponse,
    include_in_schema=False,
    dependencies=[Depends(_forbid_visitor_restricted_insight_data)],
)
def get_pbnopen_dashboard_people_endpoint(
    filters: PbnDashboardFilters,
    db: Session = Depends(get_history_db),
):
    try:
        return get_pbnopen_dashboard_people(filters, db=db)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post(
    "/insights/pbn/database/dashboard/retirement-people",
    response_model=PbnDashboardRetirementPeopleResponse,
)
@router.post(
    "/insights-beta/pbn/dashboard/retirement-people",
    response_model=PbnDashboardRetirementPeopleResponse,
    include_in_schema=False,
)
def get_pbnopen_retirement_people_endpoint(
    filters: PbnDashboardFilters,
    horizon_months: int = 3,
    db: Session = Depends(get_history_db),
):
    try:
        return get_pbnopen_retirement_people(filters, horizon_months=horizon_months, db=db)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post(
    "/insights/pbn/database/dashboard/rotation-people",
    response_model=PbnDashboardRotationPeopleResponse,
)
@router.post(
    "/insights-beta/pbn/dashboard/rotation-people",
    response_model=PbnDashboardRotationPeopleResponse,
    include_in_schema=False,
)
def get_pbnopen_rotation_people_endpoint(
    filters: PbnDashboardFilters,
    db: Session = Depends(get_history_db),
):
    try:
        return get_pbnopen_rotation_people(filters, db=db)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post(
    "/insights/pbn/database/dashboard/abk-map",
    response_model=PbnAbkMapResponse,
)
@router.post(
    "/insights-beta/pbn/dashboard/abk-map",
    response_model=PbnAbkMapResponse,
    include_in_schema=False,
)
def get_pbnopen_abk_map_endpoint(
    filters: PbnDashboardFilters,
    db: Session = Depends(get_history_db),
):
    try:
        return get_pbnopen_abk_map(filters, db, use_cache=True)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post(
    "/insights/pbn/database/download/columns",
    response_model=PbnDownloadColumnsResponse,
    dependencies=[Depends(_require_download_data_access)],
)
def get_pbnopen_download_columns_endpoint(
    filters: PbnDashboardFilters,
    db: Session = Depends(get_history_db),
):
    try:
        return get_download_columns(filters, db=db)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post(
    "/insights/pbn/database/download",
    dependencies=[Depends(_require_download_data_access)],
)
def download_pbnopen_dataset_endpoint(
    request: PbnDownloadRequest,
    db: Session = Depends(get_history_db),
):
    try:
        content, media_type, filename = export_pbnopen_dataset(request, db)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Failed to generate Insight Hub dataset export.")
        raise HTTPException(
            status_code=500,
            detail="Failed to generate dataset export file.",
        ) from exc
    return Response(
        content=content,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
