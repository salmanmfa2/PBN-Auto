from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
import json
import logging
import math
import os
import statistics
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.flight_estimate import (
    FlightApiMonthlyUsage,
    FlightPriceCache,
    RefAirport,
)
from app.services.flight_estimate.airport_resolver import (
    determine_travel_mode,
    estimate_road_km,
    haversine_km,
    load_units_and_airports,
    resolve_unit_airport,
    serialize_airport,
)
from app.services.flight_estimate.constants import (
    CACHE_STALE_WARNING_DAYS,
    CACHE_TTL_DAYS,
    CAR_BASE_IDR,
    CAR_BASE_KM,
    CAR_EXTRA_PER_KM_IDR,
    FLIGHT_FALLBACK_BASE_IDR,
    FLIGHT_FALLBACK_PER_KM_IDR,
    ROAD_DETOUR_FACTOR,
    SERPAPI_FREE_MONTHLY_LIMIT,
    TRAIN_BASE_IDR,
    TRAIN_ECON_PER_KM_IDR,
    TRAIN_EXEC_PER_KM_IDR,
)
from app.services.flight_estimate.links import (
    build_google_flights_url,
    build_google_maps_url,
)

logger = logging.getLogger(__name__)


def _as_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _resolve_formula(raw: dict[str, Any] | None) -> dict[str, Any]:
    cfg = raw or {}
    return {
        "car_base_km": float(cfg.get("car_base_km") if cfg.get("car_base_km") is not None else CAR_BASE_KM),
        "car_base_idr": int(cfg.get("car_base_idr") if cfg.get("car_base_idr") is not None else CAR_BASE_IDR),
        "car_extra_per_km_idr": int(
            cfg.get("car_extra_per_km_idr")
            if cfg.get("car_extra_per_km_idr") is not None
            else CAR_EXTRA_PER_KM_IDR
        ),
        "car_max_idr": int(cfg["car_max_idr"]) if cfg.get("car_max_idr") is not None else None,
        "train_base_idr": int(
            cfg.get("train_base_idr") if cfg.get("train_base_idr") is not None else TRAIN_BASE_IDR
        ),
        "train_exec_per_km_idr": int(
            cfg.get("train_exec_per_km_idr")
            if cfg.get("train_exec_per_km_idr") is not None
            else TRAIN_EXEC_PER_KM_IDR
        ),
        "train_econ_per_km_idr": int(
            cfg.get("train_econ_per_km_idr")
            if cfg.get("train_econ_per_km_idr") is not None
            else TRAIN_ECON_PER_KM_IDR
        ),
        "train_max_idr": int(cfg["train_max_idr"]) if cfg.get("train_max_idr") is not None else None,
        "road_detour_factor": float(
            cfg.get("road_detour_factor")
            if cfg.get("road_detour_factor") is not None
            else ROAD_DETOUR_FACTOR
        ),
    }


def calculate_car_cost(
    road_km: float,
    formula: dict[str, Any] | None = None,
) -> int:
    """Compute car feeder/direct cost using default or user-defined formula and optional SBM cap."""
    f = _resolve_formula(formula)
    if road_km <= f["car_base_km"]:
        raw = f["car_base_idr"]
    else:
        extra_km = math.ceil(road_km - f["car_base_km"])
        raw = f["car_base_idr"] + extra_km * f["car_extra_per_km_idr"]
    if f["car_max_idr"] is not None:
        return min(raw, f["car_max_idr"])
    return raw


def calculate_train_cost(
    road_km: float,
    formula: dict[str, Any] | None = None,
) -> tuple[int, int]:
    """Return (economy_idr, executive_idr) 1-way KAI train estimate with optional SBM cap."""
    f = _resolve_formula(formula)
    rounded_km = max(0, round(road_km))
    econ = f["train_base_idr"] + rounded_km * f["train_econ_per_km_idr"]
    exec_fare = f["train_base_idr"] + rounded_km * f["train_exec_per_km_idr"]
    if f["train_max_idr"] is not None:
        econ = min(econ, f["train_max_idr"])
        exec_fare = min(exec_fare, f["train_max_idr"])
    return econ, exec_fare


def calculate_flight_fallback(straight_km: float) -> tuple[int, int, int]:
    """Return (min_idr, median_idr, max_idr) distance-based domestic flight estimate."""
    raw = FLIGHT_FALLBACK_BASE_IDR + max(0.0, straight_km) * FLIGHT_FALLBACK_PER_KM_IDR
    median_price = max(500_000, int(round(raw / 10_000.0) * 10_000))
    min_price = max(450_000, int(round((median_price * 0.85) / 10_000.0) * 10_000))
    max_price = int(round((median_price * 1.25) / 10_000.0) * 10_000)
    return min_price, median_price, max_price


def default_planning_date(today: date | None = None) -> date:
    """Return the first Wednesday at least 21 days from today to avoid fare spikes."""
    base = (today or date.today()) + timedelta(days=21)
    # Wednesday is weekday 2 (Mon=0, Tue=1, Wed=2)
    days_until_wednesday = (2 - base.weekday()) % 7
    return base + timedelta(days=days_until_wednesday)


def _current_year_month(now_utc: datetime | None = None) -> str:
    return (now_utc or datetime.now(timezone.utc)).strftime("%Y-%m")


def _get_serpapi_api_key() -> str:
    return os.getenv("SERPAPI_API_KEY", "").strip()


def get_quota_status(db: Session, now_utc: datetime | None = None) -> dict[str, Any]:
    year_month = _current_year_month(now_utc)
    usage = db.get(FlightApiMonthlyUsage, year_month)
    calls_used = int(usage.calls_used) if usage is not None else 0
    api_configured = bool(_get_serpapi_api_key())
    return {
        "year_month": year_month,
        "monthly_limit": SERPAPI_FREE_MONTHLY_LIMIT,
        "calls_used": calls_used,
        "calls_remaining": max(0, SERPAPI_FREE_MONTHLY_LIMIT - calls_used),
        "api_configured": api_configured,
    }


def _increment_monthly_usage(db: Session, now_utc: datetime) -> None:
    year_month = _current_year_month(now_utc)
    usage = db.get(FlightApiMonthlyUsage, year_month)
    if usage is None:
        usage = FlightApiMonthlyUsage(
            year_month=year_month,
            calls_used=1,
            updated_at=now_utc,
        )
        db.add(usage)
    else:
        usage.calls_used = int(usage.calls_used) + 1
        usage.updated_at = now_utc


def _parse_serpapi_flights_payload(payload: dict[str, Any]) -> dict[str, Any] | None:
    itineraries: list[dict[str, Any]] = []
    for key in ("best_flights", "other_flights"):
        items = payload.get(key)
        if isinstance(items, list):
            for entry in items:
                if isinstance(entry, dict) and isinstance(entry.get("price"), (int, float)):
                    if int(entry["price"]) > 0:
                        itineraries.append(entry)

    if not itineraries:
        return None

    prices = [int(item["price"]) for item in itineraries]
    cheapest = min(itineraries, key=lambda item: int(item["price"]))
    legs = cheapest.get("flights") or []
    airlines: list[str] = []
    for leg in legs:
        if isinstance(leg, dict):
            name = str(leg.get("airline") or "").strip()
            if name and name not in airlines:
                airlines.append(name)

    duration_val = cheapest.get("total_duration")
    duration_min = int(duration_val) if isinstance(duration_val, (int, float)) else None

    return {
        "min_price_idr": min(prices),
        "median_price_idr": int(statistics.median(prices)),
        "max_price_idr": max(prices),
        "cheapest_airline": " / ".join(airlines)[:128] if airlines else None,
        "stops": max(0, len(legs) - 1) if legs else None,
        "duration_min": duration_min,
        "raw_summary_json": json.dumps(
            {"option_count": len(itineraries), "search_id": payload.get("search_metadata", {}).get("id")},
            ensure_ascii=False,
        ),
    }


def fetch_serpapi_google_flights(
    origin_iata: str,
    dest_iata: str,
    target_date: date,
    api_key: str,
) -> tuple[bool, dict[str, Any] | None]:
    """Query SerpApi Google Flights (one-way IDR). Returns (request_billed, parsed_quote)."""
    params = urlencode(
        {
            "engine": "google_flights",
            "departure_id": origin_iata.upper(),
            "arrival_id": dest_iata.upper(),
            "outbound_date": target_date.isoformat(),
            "type": "2",
            "currency": "IDR",
            "hl": "id",
            "gl": "id",
            "api_key": api_key,
        }
    )
    url = f"https://serpapi.com/search.json?{params}"
    request = Request(url, headers={"Accept": "application/json"})

    try:
        with urlopen(request, timeout=15) as response:
            body = response.read().decode("utf-8")
        payload = json.loads(body)
    except (HTTPError, URLError, TimeoutError, json.JSONDecodeError, OSError) as exc:
        logger.warning("SerpApi flight lookup failed for %s->%s: %s", origin_iata, dest_iata, exc)
        return False, None

    if payload.get("error"):
        logger.warning("SerpApi returned error for %s->%s: %s", origin_iata, dest_iata, payload["error"])
        return True, None

    return True, _parse_serpapi_flights_payload(payload)


def get_or_fetch_flight_quote(
    db: Session,
    origin_ap: RefAirport,
    dest_ap: RefAirport,
    target_date: date,
    force_refresh: bool,
    flight_straight_km: float,
) -> dict[str, Any]:
    """Return cached, live SerpApi, or fallback one-way domestic flight quote."""
    now_utc = datetime.now(timezone.utc)
    exact_cached = db.scalar(
        select(FlightPriceCache).where(
            FlightPriceCache.origin_iata == origin_ap.iata_code,
            FlightPriceCache.dest_iata == dest_ap.iata_code,
            FlightPriceCache.target_date == target_date,
        )
    )
    cached = exact_cached
    if cached is None and not force_refresh:
        cached = db.scalar(
            select(FlightPriceCache)
            .where(
                FlightPriceCache.origin_iata == origin_ap.iata_code,
                FlightPriceCache.dest_iata == dest_ap.iata_code,
            )
            .order_by(FlightPriceCache.fetched_at.desc())
        )

    # Strict cache-first policy: never auto-expire and burn SerpApi credits
    # unless the user explicitly clicks Sync / Refresh (force_refresh=True).
    if cached is not None and not force_refresh:
        fetched_at = _as_utc(cached.fetched_at)
        age_days = max(0, (now_utc - fetched_at).days)
        is_stale = age_days > CACHE_STALE_WARNING_DAYS
        return {
            "min_price_idr": int(cached.min_price_idr),
            "median_price_idr": int(cached.median_price_idr),
            "max_price_idr": int(cached.max_price_idr),
            "cheapest_airline": cached.cheapest_airline,
            "stops": cached.stops,
            "duration_min": cached.duration_min,
            "source": "cache",
            "cache_age_days": age_days,
            "is_stale": is_stale,
            "fetched_at": fetched_at,
            "cached_target_date": cached.target_date,
            "fallback_notice": None,
        }

    quota = get_quota_status(db, now_utc)
    api_key = _get_serpapi_api_key()
    fallback_notice: str | None = None

    if api_key and quota["calls_remaining"] > 0:
        billed, parsed = fetch_serpapi_google_flights(
            origin_ap.iata_code,
            dest_ap.iata_code,
            target_date,
            api_key,
        )
        if billed:
            _increment_monthly_usage(db, now_utc)
        if parsed is not None:
            expires_at = now_utc + timedelta(days=CACHE_TTL_DAYS)
            if exact_cached is None:
                cached = FlightPriceCache(
                    origin_iata=origin_ap.iata_code,
                    dest_iata=dest_ap.iata_code,
                    target_date=target_date,
                    provider="serpapi",
                    min_price_idr=parsed["min_price_idr"],
                    median_price_idr=parsed["median_price_idr"],
                    max_price_idr=parsed["max_price_idr"],
                    cheapest_airline=parsed["cheapest_airline"],
                    stops=parsed["stops"],
                    duration_min=parsed["duration_min"],
                    raw_summary_json=parsed["raw_summary_json"],
                    fetched_at=now_utc,
                    expires_at=expires_at,
                )
                db.add(cached)
            else:
                exact_cached.min_price_idr = parsed["min_price_idr"]
                exact_cached.median_price_idr = parsed["median_price_idr"]
                exact_cached.max_price_idr = parsed["max_price_idr"]
                exact_cached.cheapest_airline = parsed["cheapest_airline"]
                exact_cached.stops = parsed["stops"]
                exact_cached.duration_min = parsed["duration_min"]
                exact_cached.raw_summary_json = parsed["raw_summary_json"]
                exact_cached.fetched_at = now_utc
                exact_cached.expires_at = expires_at
            db.commit()
            return {
                "min_price_idr": int(parsed["min_price_idr"]),
                "median_price_idr": int(parsed["median_price_idr"]),
                "max_price_idr": int(parsed["max_price_idr"]),
                "cheapest_airline": parsed["cheapest_airline"],
                "stops": parsed["stops"],
                "duration_min": parsed["duration_min"],
                "source": "live",
                "cache_age_days": 0,
                "is_stale": False,
                "fetched_at": now_utc,
                "cached_target_date": target_date,
                "fallback_notice": None,
            }
        if billed:
            db.commit()
            fallback_notice = (
                f"Tidak ditemukan jadwal langsung/komersial {origin_ap.iata_code}→{dest_ap.iata_code} "
                f"pada {target_date.isoformat()}; menggunakan estimasi jarak."
            )
        else:
            fallback_notice = "Koneksi ke layanan tarif sedang terganggu; menggunakan estimasi jarak."
    elif not api_key:
        fallback_notice = "SERPAPI_API_KEY belum dikonfigurasi; menggunakan estimasi jarak."
    else:
        fallback_notice = (
            f"Kuota gratis SerpApi bulan {quota['year_month']} habis; menggunakan estimasi jarak."
        )

    min_fb, med_fb, max_fb = calculate_flight_fallback(flight_straight_km)
    return {
        "min_price_idr": min_fb,
        "median_price_idr": med_fb,
        "max_price_idr": max_fb,
        "cheapest_airline": None,
        "stops": None,
        "duration_min": None,
        "source": "fallback",
        "cache_age_days": None,
        "is_stale": False,
        "fetched_at": None,
        "cached_target_date": target_date,
        "fallback_notice": fallback_notice,
    }


def _strip_internal_unit(unit: dict[str, Any]) -> dict[str, Any]:
    return {k: v for k, v in unit.items() if not k.startswith("_")}


def _format_idr_text(amount: int) -> str:
    return f"Rp {amount:,}".replace(",", ".")


def _car_formula_note(formula: dict[str, Any], capped: bool) -> str:
    base_km = formula["car_base_km"]
    base_label = f"{int(base_km)}" if float(base_km).is_integer() else f"{base_km:.1f}"
    text = (
        f"Tarif darat {_format_idr_text(formula['car_base_idr'])} (≤{base_label} km) "
        f"+ {_format_idr_text(formula['car_extra_per_km_idr'])}/km"
    )
    if capped and formula["car_max_idr"] is not None:
        text += f" · Dibatasi Plafon SBM {_format_idr_text(formula['car_max_idr'])}"
    return text


def calculate_route_estimate(db: Session, payload: dict[str, Any]) -> dict[str, Any]:
    """Calculate unit-to-unit travel mode, legs, links, and 1-way / 2-way totals."""
    formula = _resolve_formula(payload.get("land_formula"))
    detour = formula["road_detour_factor"]
    units, airports = load_units_and_airports(db)
    by_key = {u["unit_key"]: u for u in units}

    origin_unit = by_key.get(payload["origin_unit_key"])
    if origin_unit is None:
        raise LookupError(f"Unit asal '{payload['origin_unit_key']}' tidak ditemukan.")

    dest_unit = by_key.get(payload["dest_unit_key"])
    if dest_unit is None:
        raise LookupError(f"Unit tujuan '{payload['dest_unit_key']}' tidak ditemukan.")

    origin_ap, orig_ap_straight, _, orig_note = resolve_unit_airport(
        origin_unit["unit_name"],
        origin_unit["latitude"],
        origin_unit["longitude"],
        airports,
    )
    dest_ap, dest_ap_straight, _, dest_note = resolve_unit_airport(
        dest_unit["unit_name"],
        dest_unit["latitude"],
        dest_unit["longitude"],
        airports,
    )
    orig_ap_road = round(max(0.0, orig_ap_straight) * detour, 1)
    dest_ap_road = round(max(0.0, dest_ap_straight) * detour, 1)

    mode, can_compare_flight, unit_straight_km, _ = determine_travel_mode(
        origin_unit,
        dest_unit,
        origin_ap,
        dest_ap,
        payload.get("force_mode", "auto"),
    )
    unit_road_km = round(max(0.0, unit_straight_km) * detour, 1)

    target_date: date = payload.get("target_date") or default_planning_date()
    trip_direction = payload.get("trip_direction", "one_way")
    pax = int(payload.get("pax", 1))
    direction_multiplier = 2 if trip_direction == "two_way" else 1

    legs: list[dict[str, Any]] = []
    google_maps_url = build_google_maps_url(
        origin_unit["latitude"],
        origin_unit["longitude"],
        dest_unit["latitude"],
        dest_unit["longitude"],
        travel_mode="transit" if mode == "train" else "driving",
    )
    google_flights_url: str | None = None
    fallback_notice: str | None = None
    economy_one_way_per_pax_idr: int | None = None

    if mode == "car":
        uncapped_car = calculate_car_cost(unit_road_km, {**formula, "car_max_idr": None})
        car_cost = calculate_car_cost(unit_road_km, formula)
        car_capped = car_cost < uncapped_car
        legs.append(
            {
                "kind": "car_direct",
                "label": "Jalur Darat Langsung (Mobil)",
                "from_name": origin_unit["unit_name"],
                "to_name": dest_unit["unit_name"],
                "from_lat": origin_unit["latitude"],
                "from_lon": origin_unit["longitude"],
                "to_lat": dest_unit["latitude"],
                "to_lon": dest_unit["longitude"],
                "distance_km": unit_road_km,
                "straight_distance_km": unit_straight_km,
                "cost_one_way_per_pax_idr": car_cost,
                "source": "formula",
                "external_url": google_maps_url,
                "external_label": "Buka Rute di Google Maps",
                "notes": (
                    f"Jarak udara {unit_straight_km:.1f} km × {detour:.1f} ≈ {unit_road_km:.1f} km · "
                    + _car_formula_note(formula, car_capped)
                ),
            }
        )
        one_way_per_pax = car_cost
    elif mode == "train":
        _, uncapped_exec = calculate_train_cost(unit_road_km, {**formula, "train_max_idr": None})
        econ_cost, exec_cost = calculate_train_cost(unit_road_km, formula)
        train_capped = exec_cost < uncapped_exec
        train_note = (
            f"Estimasi Eksekutif: {_format_idr_text(formula['train_base_idr'])} "
            f"+ {_format_idr_text(formula['train_exec_per_km_idr'])}/km (~{unit_road_km:.0f} km); "
            f"Ekonomi mulai {_format_idr_text(econ_cost)}"
        )
        if train_capped and formula["train_max_idr"] is not None:
            train_note += f" · Dibatasi Plafon SBM {_format_idr_text(formula['train_max_idr'])}"
        legs.append(
            {
                "kind": "train",
                "label": "Kereta Api (KAI Jawa)",
                "from_name": origin_unit["unit_name"],
                "to_name": dest_unit["unit_name"],
                "from_lat": origin_unit["latitude"],
                "from_lon": origin_unit["longitude"],
                "to_lat": dest_unit["latitude"],
                "to_lon": dest_unit["longitude"],
                "distance_km": unit_road_km,
                "straight_distance_km": unit_straight_km,
                "cost_one_way_per_pax_idr": exec_cost,
                "min_cost_idr": econ_cost,
                "max_cost_idr": exec_cost,
                "source": "formula",
                "external_url": google_maps_url,
                "external_label": "Lihat Rute Transit Google Maps",
                "notes": train_note,
            }
        )
        one_way_per_pax = exec_cost
        economy_one_way_per_pax_idr = econ_cost
        if can_compare_flight:
            google_flights_url = build_google_flights_url(
                origin_ap.iata_code,
                dest_ap.iata_code,
                target_date,
            )
    else:
        uncapped_orig = calculate_car_cost(orig_ap_road, {**formula, "car_max_idr": None})
        origin_feeder_cost = calculate_car_cost(orig_ap_road, formula)
        uncapped_dest = calculate_car_cost(dest_ap_road, {**formula, "car_max_idr": None})
        dest_feeder_cost = calculate_car_cost(dest_ap_road, formula)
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
            target_date=target_date,
            force_refresh=bool(payload.get("force_refresh", False)),
            flight_straight_km=flight_straight_km,
        )
        fallback_notice = quote["fallback_notice"]
        google_flights_url = build_google_flights_url(
            origin_ap.iata_code,
            dest_ap.iata_code,
            target_date,
        )

        legs.append(
            {
                "kind": "car_feeder",
                "label": f"Feeder Darat Asal → {origin_ap.iata_code}",
                "from_name": origin_unit["unit_name"],
                "to_name": f"{origin_ap.name} ({origin_ap.iata_code})",
                "from_lat": origin_unit["latitude"],
                "from_lon": origin_unit["longitude"],
                "to_lat": origin_ap.latitude,
                "to_lon": origin_ap.longitude,
                "distance_km": orig_ap_road,
                "straight_distance_km": orig_ap_straight,
                "cost_one_way_per_pax_idr": origin_feeder_cost,
                "source": "formula",
                "external_url": build_google_maps_url(
                    origin_unit["latitude"],
                    origin_unit["longitude"],
                    origin_ap.latitude,
                    origin_ap.longitude,
                    travel_mode="driving",
                ),
                "external_label": "Rute Google Maps Asal",
                "notes": orig_note or _car_formula_note(formula, origin_feeder_cost < uncapped_orig),
            }
        )
        legs.append(
            {
                "kind": "flight",
                "label": f"Penerbangan {origin_ap.iata_code} → {dest_ap.iata_code}",
                "from_name": f"{origin_ap.municipality or origin_ap.name} ({origin_ap.iata_code})",
                "to_name": f"{dest_ap.municipality or dest_ap.name} ({dest_ap.iata_code})",
                "from_lat": origin_ap.latitude,
                "from_lon": origin_ap.longitude,
                "to_lat": dest_ap.latitude,
                "to_lon": dest_ap.longitude,
                "distance_km": flight_straight_km,
                "straight_distance_km": flight_straight_km,
                "cost_one_way_per_pax_idr": quote["min_price_idr"],
                "min_cost_idr": quote["min_price_idr"],
                "max_cost_idr": quote["median_price_idr"],
                "airline": quote["cheapest_airline"],
                "stops": quote["stops"],
                "duration_min": quote["duration_min"],
                "source": quote["source"],
                "cache_age_days": quote["cache_age_days"],
                "is_stale": bool(quote.get("is_stale", False)),
                "fetched_at": quote.get("fetched_at"),
                "external_url": google_flights_url,
                "external_label": "Cek di Google Flights",
                "notes": (
                    f"Tarif dasar 1 arah terendah; median Rp {quote['median_price_idr']:,}".replace(",", ".")
                    + (
                        f" · Referensi tgl {quote['cached_target_date'].isoformat()}"
                        if quote.get("cached_target_date") and quote["cached_target_date"] != target_date
                        else ""
                    )
                ),
            }
        )
        legs.append(
            {
                "kind": "car_feeder",
                "label": f"Feeder Darat {dest_ap.iata_code} → Tujuan",
                "from_name": f"{dest_ap.name} ({dest_ap.iata_code})",
                "to_name": dest_unit["unit_name"],
                "from_lat": dest_ap.latitude,
                "from_lon": dest_ap.longitude,
                "to_lat": dest_unit["latitude"],
                "to_lon": dest_unit["longitude"],
                "distance_km": dest_ap_road,
                "straight_distance_km": dest_ap_straight,
                "cost_one_way_per_pax_idr": dest_feeder_cost,
                "source": "formula",
                "external_url": build_google_maps_url(
                    dest_ap.latitude,
                    dest_ap.longitude,
                    dest_unit["latitude"],
                    dest_unit["longitude"],
                    travel_mode="driving",
                ),
                "external_label": "Rute Google Maps Tujuan",
                "notes": dest_note or _car_formula_note(formula, dest_feeder_cost < uncapped_dest),
            }
        )
        one_way_per_pax = origin_feeder_cost + int(quote["min_price_idr"]) + dest_feeder_cost

    two_way_per_pax = one_way_per_pax * 2
    grand_total = one_way_per_pax * direction_multiplier * pax

    return {
        "origin_unit": _strip_internal_unit(origin_unit),
        "dest_unit": _strip_internal_unit(dest_unit),
        "origin_airport": serialize_airport(origin_ap),
        "dest_airport": serialize_airport(dest_ap),
        "mode": mode,
        "can_compare_flight": can_compare_flight,
        "trip_direction": trip_direction,
        "pax": pax,
        "target_date": target_date,
        "legs": legs,
        "totals": {
            "one_way_per_pax_idr": one_way_per_pax,
            "two_way_per_pax_idr": two_way_per_pax,
            "grand_total_idr": grand_total,
            "economy_one_way_per_pax_idr": economy_one_way_per_pax_idr,
        },
        "quota": get_quota_status(db),
        "google_maps_url": google_maps_url,
        "google_flights_url": google_flights_url,
        "fallback_notice": fallback_notice,
    }
