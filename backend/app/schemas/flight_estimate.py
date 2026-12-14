from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field


class FlightApiQuotaResponse(BaseModel):
    year_month: str
    monthly_limit: int
    calls_used: int
    calls_remaining: int
    api_configured: bool


class FlightEstimateUnitItem(BaseModel):
    unit_key: str
    unit_name: str
    kode_unit: str | None = None
    unit_type: str | None = None
    provinsi: str | None = None
    region: str | None = None
    latitude: float
    longitude: float
    nearest_airport_iata: str
    nearest_airport_name: str
    nearest_airport_distance_km: float


class FlightEstimateUnitsResponse(BaseModel):
    units: list[FlightEstimateUnitItem]
    total_units: int
    quota: FlightApiQuotaResponse


class LandFormulaConfig(BaseModel):
    car_base_km: float = Field(default=2.0, ge=0.0, le=50.0)
    car_base_idr: int = Field(default=25_000, ge=0, le=10_000_000)
    car_extra_per_km_idr: int = Field(default=15_000, ge=0, le=1_000_000)
    car_max_idr: int | None = Field(default=None, ge=0, le=100_000_000)
    train_base_idr: int = Field(default=50_000, ge=0, le=10_000_000)
    train_exec_per_km_idr: int = Field(default=1_000, ge=0, le=500_000)
    train_econ_per_km_idr: int = Field(default=600, ge=0, le=500_000)
    train_max_idr: int | None = Field(default=None, ge=0, le=100_000_000)
    road_detour_factor: float = Field(default=1.3, ge=1.0, le=2.5)


class FlightEstimateCalculateRequest(BaseModel):
    origin_unit_key: str = Field(..., min_length=1, max_length=64)
    dest_unit_key: str = Field(..., min_length=1, max_length=64)
    trip_direction: Literal["one_way", "two_way"] = "one_way"
    pax: int = Field(default=1, ge=1, le=6)
    target_date: date | None = None
    force_mode: Literal["auto", "flight"] = "auto"
    force_refresh: bool = False
    save_history: bool = True
    land_formula: LandFormulaConfig | None = None


class RouteAirportInfo(BaseModel):
    iata_code: str
    name: str
    municipality: str | None = None
    provinsi: str | None = None
    island_group: str
    airport_tier: str
    latitude: float
    longitude: float


class RouteLegItem(BaseModel):
    kind: Literal["car_feeder", "car_direct", "train", "flight"]
    label: str
    from_name: str
    to_name: str
    from_lat: float
    from_lon: float
    to_lat: float
    to_lon: float
    distance_km: float
    straight_distance_km: float
    cost_one_way_per_pax_idr: int
    min_cost_idr: int | None = None
    max_cost_idr: int | None = None
    airline: str | None = None
    stops: int | None = None
    duration_min: int | None = None
    source: Literal["formula", "live", "cache", "fallback"]
    cache_age_days: int | None = None
    is_stale: bool = False
    fetched_at: datetime | None = None
    external_url: str
    external_label: str
    notes: str | None = None


class EstimateTotals(BaseModel):
    one_way_per_pax_idr: int
    two_way_per_pax_idr: int
    grand_total_idr: int
    economy_one_way_per_pax_idr: int | None = None


class FlightEstimateCalculateResponse(BaseModel):
    origin_unit: FlightEstimateUnitItem
    dest_unit: FlightEstimateUnitItem
    origin_airport: RouteAirportInfo
    dest_airport: RouteAirportInfo
    mode: Literal["car", "train", "flight"]
    can_compare_flight: bool
    trip_direction: Literal["one_way", "two_way"]
    pax: int
    target_date: date
    legs: list[RouteLegItem]
    totals: EstimateTotals
    quota: FlightApiQuotaResponse
    google_maps_url: str
    google_flights_url: str | None = None
    fallback_notice: str | None = None


class FlightPriceCacheItem(BaseModel):
    id: int
    origin_iata: str
    origin_airport_name: str
    dest_iata: str
    dest_airport_name: str
    target_date: date
    provider: str
    min_price_idr: int
    median_price_idr: int
    max_price_idr: int
    cheapest_airline: str | None = None
    stops: int | None = None
    duration_min: int | None = None
    fetched_at: datetime
    age_days: int
    is_stale: bool


class FlightPriceCacheListResponse(BaseModel):
    items: list[FlightPriceCacheItem]
    total_items: int
    stale_count: int
    quota: FlightApiQuotaResponse


class FlightPriceCacheRefreshResponse(BaseModel):
    item: FlightPriceCacheItem
    source: Literal["live", "fallback"]
    fallback_notice: str | None = None
    quota: FlightApiQuotaResponse


class FlightEstimateHistoryItem(BaseModel):
    id: int
    origin_unit_key: str
    origin_unit_name: str
    dest_unit_key: str
    dest_unit_name: str
    origin_iata: str
    dest_iata: str
    mode: Literal["car", "train", "flight"]
    trip_direction: Literal["one_way", "two_way"]
    pax: int
    target_date: date
    one_way_per_pax_idr: int
    grand_total_idr: int
    created_at: datetime
    snapshot: FlightEstimateCalculateResponse


class FlightEstimateHistoryListResponse(BaseModel):
    items: list[FlightEstimateHistoryItem]
    total_items: int
