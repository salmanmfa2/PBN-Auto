from __future__ import annotations

from datetime import datetime, timezone
import json
from typing import Any

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.models.flight_estimate import (
    FlightEstimateHistory,
    FlightPriceCache,
    RefAirport,
)
from app.services.flight_estimate.airport_resolver import (
    ensure_airports_seeded,
    haversine_km,
)
from app.services.flight_estimate.constants import CACHE_STALE_WARNING_DAYS
from app.services.flight_estimate.pricing_engine import (
    _as_utc,
    get_or_fetch_flight_quote,
    get_quota_status,
)

MAX_HISTORY_PER_USER = 30


def _serialize_cache_row(
    row: FlightPriceCache,
    airports_by_iata: dict[str, RefAirport],
    now_utc: datetime,
) -> dict[str, Any]:
    fetched_at = _as_utc(row.fetched_at)
    age_days = max(0, (now_utc - fetched_at).days)
    origin_ap = airports_by_iata.get(row.origin_iata.upper())
    dest_ap = airports_by_iata.get(row.dest_iata.upper())
    return {
        "id": row.id,
        "origin_iata": row.origin_iata,
        "origin_airport_name": origin_ap.name if origin_ap else row.origin_iata,
        "dest_iata": row.dest_iata,
        "dest_airport_name": dest_ap.name if dest_ap else row.dest_iata,
        "target_date": row.target_date,
        "provider": row.provider,
        "min_price_idr": int(row.min_price_idr),
        "median_price_idr": int(row.median_price_idr),
        "max_price_idr": int(row.max_price_idr),
        "cheapest_airline": row.cheapest_airline,
        "stops": row.stops,
        "duration_min": row.duration_min,
        "fetched_at": fetched_at,
        "age_days": age_days,
        "is_stale": age_days > CACHE_STALE_WARNING_DAYS,
    }


def list_cached_routes(db: Session) -> dict[str, Any]:
    airports = ensure_airports_seeded(db)
    airports_by_iata = {ap.iata_code.upper(): ap for ap in airports}
    rows = db.scalars(
        select(FlightPriceCache).order_by(FlightPriceCache.fetched_at.desc(), FlightPriceCache.id.desc())
    ).all()
    now_utc = datetime.now(timezone.utc)
    items = [_serialize_cache_row(row, airports_by_iata, now_utc) for row in rows]
    stale_count = sum(1 for item in items if item["is_stale"])
    return {
        "items": items,
        "total_items": len(items),
        "stale_count": stale_count,
        "quota": get_quota_status(db, now_utc),
    }


def refresh_cached_route(db: Session, cache_id: int) -> dict[str, Any]:
    row = db.get(FlightPriceCache, cache_id)
    if row is None:
        raise LookupError(f"Data cache tarif ID {cache_id} tidak ditemukan.")

    airports = ensure_airports_seeded(db)
    airports_by_iata = {ap.iata_code.upper(): ap for ap in airports}
    origin_ap = airports_by_iata.get(row.origin_iata.upper())
    dest_ap = airports_by_iata.get(row.dest_iata.upper())
    if origin_ap is None or dest_ap is None:
        raise LookupError(
            f"Referensi bandara untuk rute {row.origin_iata}→{row.dest_iata} tidak ditemukan."
        )

    flight_straight_km = round(
        haversine_km(
            origin_ap.latitude,
            origin_ap.longitude,
            dest_ap.latitude,
            dest_ap.longitude,
        ),
        1,
    )
    quote = get_or_fetch_flight_quote(
        db=db,
        origin_ap=origin_ap,
        dest_ap=dest_ap,
        target_date=row.target_date,
        force_refresh=True,
        flight_straight_km=flight_straight_km,
    )
    db.refresh(row)
    now_utc = datetime.now(timezone.utc)
    return {
        "item": _serialize_cache_row(row, airports_by_iata, now_utc),
        "source": "live" if quote["source"] == "live" else "fallback",
        "fallback_notice": quote.get("fallback_notice"),
        "quota": get_quota_status(db, now_utc),
    }


def delete_cached_route(db: Session, cache_id: int) -> None:
    row = db.get(FlightPriceCache, cache_id)
    if row is None:
        raise LookupError(f"Data cache tarif ID {cache_id} tidak ditemukan.")
    db.delete(row)
    db.commit()


def save_estimate_history(
    db: Session,
    username: str,
    result_dict: dict[str, Any],
) -> dict[str, Any]:
    now_utc = datetime.now(timezone.utc)
    snapshot_json = json.dumps(result_dict, ensure_ascii=False, default=str)
    record = FlightEstimateHistory(
        username=username,
        origin_unit_key=str(result_dict["origin_unit"]["unit_key"]),
        origin_unit_name=str(result_dict["origin_unit"]["unit_name"]),
        dest_unit_key=str(result_dict["dest_unit"]["unit_key"]),
        dest_unit_name=str(result_dict["dest_unit"]["unit_name"]),
        origin_iata=str(result_dict["origin_airport"]["iata_code"]),
        dest_iata=str(result_dict["dest_airport"]["iata_code"]),
        mode=str(result_dict["mode"]),
        trip_direction=str(result_dict["trip_direction"]),
        pax=int(result_dict["pax"]),
        target_date=result_dict["target_date"],
        one_way_per_pax_idr=int(result_dict["totals"]["one_way_per_pax_idr"]),
        grand_total_idr=int(result_dict["totals"]["grand_total_idr"]),
        result_json=snapshot_json,
        created_at=now_utc,
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    # Keep history bounded per user
    stale_ids = db.scalars(
        select(FlightEstimateHistory.id)
        .where(FlightEstimateHistory.username == username)
        .order_by(FlightEstimateHistory.created_at.desc(), FlightEstimateHistory.id.desc())
        .offset(MAX_HISTORY_PER_USER)
    ).all()
    if stale_ids:
        db.execute(
            delete(FlightEstimateHistory).where(FlightEstimateHistory.id.in_(stale_ids))
        )
        db.commit()

    return _serialize_history_row(record)


def _serialize_history_row(row: FlightEstimateHistory) -> dict[str, Any]:
    return {
        "id": row.id,
        "origin_unit_key": row.origin_unit_key,
        "origin_unit_name": row.origin_unit_name,
        "dest_unit_key": row.dest_unit_key,
        "dest_unit_name": row.dest_unit_name,
        "origin_iata": row.origin_iata,
        "dest_iata": row.dest_iata,
        "mode": row.mode,
        "trip_direction": row.trip_direction,
        "pax": int(row.pax),
        "target_date": row.target_date,
        "one_way_per_pax_idr": int(row.one_way_per_pax_idr),
        "grand_total_idr": int(row.grand_total_idr),
        "created_at": _as_utc(row.created_at),
        "snapshot": json.loads(row.result_json),
    }


def list_estimate_history(
    db: Session,
    username: str,
    limit: int = MAX_HISTORY_PER_USER,
) -> dict[str, Any]:
    rows = db.scalars(
        select(FlightEstimateHistory)
        .where(FlightEstimateHistory.username == username)
        .order_by(FlightEstimateHistory.created_at.desc(), FlightEstimateHistory.id.desc())
        .limit(limit)
    ).all()
    items = [_serialize_history_row(row) for row in rows]
    return {
        "items": items,
        "total_items": len(items),
    }


def delete_estimate_history_item(
    db: Session,
    username: str,
    history_id: int,
) -> None:
    row = db.scalar(
        select(FlightEstimateHistory).where(
            FlightEstimateHistory.id == history_id,
            FlightEstimateHistory.username == username,
        )
    )
    if row is None:
        raise LookupError(f"Riwayat estimasi ID {history_id} tidak ditemukan.")
    db.delete(row)
    db.commit()


def clear_estimate_history(db: Session, username: str) -> None:
    db.execute(
        delete(FlightEstimateHistory).where(FlightEstimateHistory.username == username)
    )
    db.commit()
