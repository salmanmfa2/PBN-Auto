from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.auth import get_optional_current_user
from app.api.menu_access import require_menu_access
from app.history_db import get_history_db
from app.models.auth import User
from app.schemas.flight_estimate import (
    FlightApiQuotaResponse,
    FlightEstimateCalculateRequest,
    FlightEstimateCalculateResponse,
    FlightEstimateHistoryListResponse,
    FlightEstimateUnitsResponse,
    FlightPriceCacheListResponse,
    FlightPriceCacheRefreshResponse,
)
from app.services import flight_estimate as flight_estimate_service

router = APIRouter(
    prefix="/insights/pbn/database/flight-estimate",
    tags=["flight-estimate"],
    dependencies=[Depends(require_menu_access("insights-beta", "view"))],
)


def _resolve_username(user: User | None) -> str:
    return user.user if user is not None else "guest"


@router.get("/units", response_model=FlightEstimateUnitsResponse)
def list_flight_estimate_units_endpoint(
    db: Session = Depends(get_history_db),
):
    units = flight_estimate_service.list_selectable_units(db)
    quota = flight_estimate_service.get_quota_status(db)
    return {
        "units": units,
        "total_units": len(units),
        "quota": quota,
    }


@router.get("/quota", response_model=FlightApiQuotaResponse)
def get_flight_estimate_quota_endpoint(
    db: Session = Depends(get_history_db),
):
    return flight_estimate_service.get_quota_status(db)


@router.post("/calculate", response_model=FlightEstimateCalculateResponse)
def calculate_flight_estimate_endpoint(
    payload: FlightEstimateCalculateRequest,
    db: Session = Depends(get_history_db),
    current_user: User | None = Depends(get_optional_current_user),
):
    try:
        result = flight_estimate_service.calculate_route_estimate(
            db,
            payload.model_dump(),
        )
        if payload.save_history:
            flight_estimate_service.save_estimate_history(
                db,
                _resolve_username(current_user),
                result,
            )
        return result
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/cache", response_model=FlightPriceCacheListResponse)
def list_flight_price_cache_endpoint(
    db: Session = Depends(get_history_db),
):
    return flight_estimate_service.list_cached_routes(db)


@router.post("/cache/{cache_id}/refresh", response_model=FlightPriceCacheRefreshResponse)
def refresh_flight_price_cache_endpoint(
    cache_id: int,
    db: Session = Depends(get_history_db),
):
    try:
        return flight_estimate_service.refresh_cached_route(db, cache_id)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.delete("/cache/{cache_id}", status_code=204)
def delete_flight_price_cache_endpoint(
    cache_id: int,
    db: Session = Depends(get_history_db),
):
    try:
        flight_estimate_service.delete_cached_route(db, cache_id)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/history", response_model=FlightEstimateHistoryListResponse)
def list_flight_estimate_history_endpoint(
    db: Session = Depends(get_history_db),
    current_user: User | None = Depends(get_optional_current_user),
):
    return flight_estimate_service.list_estimate_history(
        db,
        _resolve_username(current_user),
    )


@router.delete("/history/{history_id}", status_code=204)
def delete_flight_estimate_history_item_endpoint(
    history_id: int,
    db: Session = Depends(get_history_db),
    current_user: User | None = Depends(get_optional_current_user),
):
    try:
        flight_estimate_service.delete_estimate_history_item(
            db,
            _resolve_username(current_user),
            history_id,
        )
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.delete("/history", status_code=204)
def clear_flight_estimate_history_endpoint(
    db: Session = Depends(get_history_db),
    current_user: User | None = Depends(get_optional_current_user),
):
    flight_estimate_service.clear_estimate_history(
        db,
        _resolve_username(current_user),
    )
