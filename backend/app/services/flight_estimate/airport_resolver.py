from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any

import openpyxl
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.flight_estimate import RefAirport
from app.models.unit_standard import UnitStandard
from app.services import unit_standard_service
from app.services.flight_estimate.constants import (
    JAVA_COMPARE_FLIGHT_MIN_KM,
    KANTOR_PUSAT_UNITS,
    ROAD_DETOUR_FACTOR,
    SAME_ISLAND_CAR_MAX_KM,
    UNIT_AIRPORT_OVERRIDES,
)

DEFAULT_AIRPORTS_JSON = (
    Path(__file__).resolve().parents[3] / "data-source" / "indonesia_airports.json"
)
AIRPORT_SHEET_NAME = "Ref Lokasi Bandara"
_EARTH_RADIUS_KM = 6371.0


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Return great-circle Haversine distance in kilometers."""
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lon2 - lon1)
    a = (
        math.sin(d_phi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2.0) ** 2
    )
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return _EARTH_RADIUS_KM * c


def estimate_road_km(straight_km: float) -> float:
    """Estimate road distance from straight-line Haversine distance."""
    return round(max(0.0, straight_km) * ROAD_DETOUR_FACTOR, 1)


def _load_workbook_airport_rows(workbook_path: Path) -> list[dict[str, Any]]:
    if not workbook_path.exists():
        return []
    wb = openpyxl.load_workbook(workbook_path, read_only=True, data_only=True)
    try:
        if AIRPORT_SHEET_NAME not in wb.sheetnames:
            return []
        sheet = wb[AIRPORT_SHEET_NAME]
        rows = [row for row in sheet.iter_rows(values_only=True) if any(cell is not None for cell in row)]
    finally:
        wb.close()

    if len(rows) < 2:
        return []
    headers = [str(cell).strip().casefold() if cell is not None else "" for cell in rows[0]]
    col_idx = {name: idx for idx, name in enumerate(headers)}
    if "iata_code" not in col_idx or "latitude" not in col_idx or "longitude" not in col_idx:
        return []

    parsed: list[dict[str, Any]] = []
    for raw in rows[1:]:
        def _val(key: str) -> Any:
            idx = col_idx.get(key)
            return raw[idx] if idx is not None and idx < len(raw) else None

        iata = str(_val("iata_code") or "").strip().upper()
        if not iata:
            continue
        try:
            lat = float(_val("latitude"))
            lon = float(_val("longitude"))
        except (TypeError, ValueError):
            continue
        parsed.append(
            {
                "iata_code": iata,
                "icao_code": str(_val("icao_code") or "").strip().upper() or None,
                "name": str(_val("name") or iata).strip(),
                "municipality": str(_val("municipality") or "").strip() or None,
                "provinsi": str(_val("provinsi") or "").strip() or None,
                "region": str(_val("region") or "").strip() or None,
                "island_group": str(_val("island_group") or "indonesia").strip() or "indonesia",
                "airport_tier": str(_val("airport_tier") or "medium").strip().lower(),
                "scheduled_service": True,
                "latitude": lat,
                "longitude": lon,
                "is_active": True,
            }
        )
    return parsed


def ensure_airports_seeded(
    db: Session,
    airports_json_path: Path | None = None,
    workbook_path: Path | None = None,
) -> list[RefAirport]:
    """Ensure ref_airports is populated from bundled JSON and optional Excel sheet."""
    existing = list(
        db.scalars(select(RefAirport).where(RefAirport.is_active.is_(True))).all()
    )
    if existing:
        return existing

    json_path = airports_json_path or DEFAULT_AIRPORTS_JSON
    records: dict[str, dict[str, Any]] = {}
    if json_path.exists():
        with json_path.open("r", encoding="utf-8") as handle:
            for item in json.load(handle):
                iata = str(item.get("iata_code") or "").strip().upper()
                if iata:
                    records[iata] = item

    excel_rows = _load_workbook_airport_rows(
        workbook_path or unit_standard_service.DEFAULT_LOCATION_WORKBOOK
    )
    for row in excel_rows:
        records[row["iata_code"]] = row

    if not records:
        return []

    existing_all = {
        row.iata_code: row for row in db.scalars(select(RefAirport)).all()
    }
    for iata, item in records.items():
        if iata in existing_all:
            continue
        db.add(
            RefAirport(
                iata_code=iata,
                icao_code=item.get("icao_code"),
                name=str(item["name"]),
                municipality=item.get("municipality"),
                provinsi=item.get("provinsi"),
                region=item.get("region"),
                island_group=str(item.get("island_group") or "indonesia"),
                airport_tier=str(item.get("airport_tier") or "medium"),
                scheduled_service=bool(item.get("scheduled_service", True)),
                latitude=float(item["latitude"]),
                longitude=float(item["longitude"]),
                is_active=bool(item.get("is_active", True)),
            )
        )
    db.commit()
    return list(
        db.scalars(select(RefAirport).where(RefAirport.is_active.is_(True))).all()
    )


def resolve_unit_airport(
    unit_name: str,
    lat: float,
    lon: float,
    airports: list[RefAirport],
) -> tuple[RefAirport, float, float, str | None]:
    """Resolve a unit to its best commercial airport with Haversine and road km."""
    if not airports:
        raise RuntimeError("Data referensi bandara belum tersedia.")

    by_iata = {ap.iata_code.upper(): ap for ap in airports}
    override = UNIT_AIRPORT_OVERRIDES.get(unit_name.strip().casefold())
    if override is not None:
        iata, notes = override
        matched = by_iata.get(iata.upper())
        if matched is not None:
            straight = round(haversine_km(lat, lon, matched.latitude, matched.longitude), 1)
            return matched, straight, estimate_road_km(straight), notes

    candidates = [
        ap
        for ap in airports
        if ap.scheduled_service and ap.airport_tier in {"large", "medium"}
    ]
    if not candidates:
        candidates = airports

    # Prefer a major international/primary hub ('large') if one lies within 45 km
    # (e.g., Jabodetabek units resolve to CGK rather than secondary metro HLP).
    large_nearby = [
        ap
        for ap in candidates
        if ap.airport_tier == "large"
        and haversine_km(lat, lon, ap.latitude, ap.longitude) <= 45.0
    ]
    pool = large_nearby if large_nearby else candidates

    nearest = min(
        pool,
        key=lambda ap: haversine_km(lat, lon, ap.latitude, ap.longitude),
    )
    straight = round(haversine_km(lat, lon, nearest.latitude, nearest.longitude), 1)
    return nearest, straight, estimate_road_km(straight), None


def serialize_airport(airport: RefAirport) -> dict[str, Any]:
    return {
        "iata_code": airport.iata_code,
        "name": airport.name,
        "municipality": airport.municipality,
        "provinsi": airport.provinsi,
        "island_group": airport.island_group,
        "airport_tier": airport.airport_tier,
        "latitude": airport.latitude,
        "longitude": airport.longitude,
    }


def load_units_and_airports(
    db: Session,
) -> tuple[list[dict[str, Any]], list[RefAirport]]:
    """Load all selectable units (12 Kantor Pusat + vertical units) and airports."""
    unit_standard_service.ensure_unit_locations_seeded(db)
    airports = ensure_airports_seeded(db)

    units: list[dict[str, Any]] = []
    for kp in KANTOR_PUSAT_UNITS:
        ap, straight_km, road_km, _ = resolve_unit_airport(
            kp["unit_name"], kp["latitude"], kp["longitude"], airports
        )
        units.append(
            {
                **kp,
                "nearest_airport_iata": ap.iata_code,
                "nearest_airport_name": ap.name,
                "nearest_airport_distance_km": road_km,
                "_straight_airport_km": straight_km,
            }
        )

    db_rows = db.scalars(
        select(UnitStandard)
        .where(UnitStandard.is_active.is_(True))
        .order_by(UnitStandard.region.asc(), UnitStandard.provinsi.asc(), UnitStandard.unit_name.asc())
    ).all()

    for row in db_rows:
        if row.latitude is None or row.longitude is None:
            continue
        ap, straight_km, road_km, _ = resolve_unit_airport(
            row.unit_name, row.latitude, row.longitude, airports
        )
        units.append(
            {
                "unit_key": f"abk-{row.id}",
                "unit_name": row.unit_name,
                "kode_unit": row.kode_unit,
                "unit_type": row.unit_type,
                "provinsi": row.provinsi,
                "region": row.region,
                "latitude": float(row.latitude),
                "longitude": float(row.longitude),
                "nearest_airport_iata": ap.iata_code,
                "nearest_airport_name": ap.name,
                "nearest_airport_distance_km": road_km,
                "_straight_airport_km": straight_km,
            }
        )

    return units, airports


def list_selectable_units(db: Session) -> list[dict[str, Any]]:
    """Return public selectable unit catalog with nearest airport metadata."""
    units, _ = load_units_and_airports(db)
    return [
        {k: v for k, v in item.items() if not k.startswith("_")}
        for item in units
    ]


def determine_travel_mode(
    origin_unit: dict[str, Any],
    dest_unit: dict[str, Any],
    origin_ap: RefAirport,
    dest_ap: RefAirport,
    force_mode: str,
) -> tuple[str, bool, float, float]:
    """Determine transport mode ('car', 'train', 'flight') and direct unit distances."""
    if origin_unit["unit_key"] == dest_unit["unit_key"]:
        raise ValueError("Unit asal dan unit tujuan tidak boleh sama.")

    unit_straight_km = round(
        haversine_km(
            origin_unit["latitude"],
            origin_unit["longitude"],
            dest_unit["latitude"],
            dest_unit["longitude"],
        ),
        1,
    )
    unit_road_km = estimate_road_km(unit_straight_km)

    if origin_ap.iata_code == dest_ap.iata_code:
        return "car", False, unit_straight_km, unit_road_km

    if force_mode == "flight":
        return "flight", False, unit_straight_km, unit_road_km

    if origin_unit.get("region") == "Jawa" and dest_unit.get("region") == "Jawa":
        can_compare = unit_road_km >= JAVA_COMPARE_FLIGHT_MIN_KM
        return "train", can_compare, unit_straight_km, unit_road_km

    if (
        origin_ap.island_group == dest_ap.island_group
        and origin_unit.get("region") != "Papamama"
        and dest_unit.get("region") != "Papamama"
        and unit_straight_km < SAME_ISLAND_CAR_MAX_KM
    ):
        return "car", False, unit_straight_km, unit_road_km

    return "flight", False, unit_straight_km, unit_road_km
