export type TripDirection = 'one_way' | 'two_way';
export type ForceMode = 'auto' | 'flight';
export type TravelMode = 'car' | 'train' | 'flight';
export type RouteLegKind = 'car_feeder' | 'car_direct' | 'train' | 'flight';
export type PriceSource = 'formula' | 'live' | 'cache' | 'fallback';

export interface FlightApiQuota {
  year_month: string;
  monthly_limit: number;
  calls_used: number;
  calls_remaining: number;
  api_configured: boolean;
}

export interface FlightEstimateUnitItem {
  unit_key: string;
  unit_name: string;
  kode_unit: string | NoneOrString;
  unit_type: string | null;
  provinsi: string | null;
  region: string | null;
  latitude: number;
  longitude: number;
  nearest_airport_iata: string;
  nearest_airport_name: string;
  nearest_airport_distance_km: number;
}

type NoneOrString = string | null;

export interface FlightEstimateUnitsResponse {
  units: FlightEstimateUnitItem[];
  total_units: number;
  quota: FlightApiQuota;
}

export interface LandFormulaConfig {
  car_base_km: number;
  car_base_idr: number;
  car_extra_per_km_idr: number;
  car_max_idr: number | null;
  train_base_idr: number;
  train_exec_per_km_idr: number;
  train_econ_per_km_idr: number;
  train_max_idr: number | null;
  road_detour_factor: number;
}

export interface FlightEstimateCalculateRequest {
  origin_unit_key: string;
  dest_unit_key: string;
  trip_direction: TripDirection;
  pax: number;
  target_date?: string | null;
  force_mode?: ForceMode;
  force_refresh?: boolean;
  save_history?: boolean;
  land_formula?: LandFormulaConfig | null;
}

export interface RouteAirportInfo {
  iata_code: string;
  name: string;
  municipality: string | null;
  provinsi: string | null;
  island_group: string;
  airport_tier: string;
  latitude: number;
  longitude: number;
}

export interface RouteLegItem {
  kind: RouteLegKind;
  label: string;
  from_name: string;
  to_name: string;
  from_lat: number;
  from_lon: number;
  to_lat: number;
  to_lon: number;
  distance_km: number;
  straight_distance_km: number;
  cost_one_way_per_pax_idr: number;
  min_cost_idr: number | null;
  max_cost_idr: number | null;
  airline: string | null;
  stops: number | null;
  duration_min: number | null;
  source: PriceSource;
  cache_age_days: number | null;
  is_stale?: boolean;
  fetched_at?: string | null;
  external_url: string;
  external_label: string;
  notes: string | null;
}

export interface EstimateTotals {
  one_way_per_pax_idr: number;
  two_way_per_pax_idr: number;
  grand_total_idr: number;
  economy_one_way_per_pax_idr: number | null;
}

export interface FlightEstimateCalculateResponse {
  origin_unit: FlightEstimateUnitItem;
  dest_unit: FlightEstimateUnitItem;
  origin_airport: RouteAirportInfo;
  dest_airport: RouteAirportInfo;
  mode: TravelMode;
  can_compare_flight: boolean;
  trip_direction: TripDirection;
  pax: number;
  target_date: string;
  legs: RouteLegItem[];
  totals: EstimateTotals;
  quota: FlightApiQuota;
  google_maps_url: string;
  google_flights_url: string | null;
  fallback_notice: string | null;
}

export interface FlightPriceCacheItem {
  id: number;
  origin_iata: string;
  origin_airport_name: string;
  dest_iata: string;
  dest_airport_name: string;
  target_date: string;
  provider: string;
  min_price_idr: number;
  median_price_idr: number;
  max_price_idr: number;
  cheapest_airline: string | null;
  stops: number | null;
  duration_min: number | null;
  fetched_at: string;
  age_days: number;
  is_stale: boolean;
}

export interface FlightPriceCacheListResponse {
  items: FlightPriceCacheItem[];
  total_items: number;
  stale_count: number;
  quota: FlightApiQuota;
}

export interface FlightPriceCacheRefreshResponse {
  item: FlightPriceCacheItem;
  source: 'live' | 'fallback';
  fallback_notice: string | null;
  quota: FlightApiQuota;
}

export interface FlightEstimateHistoryItem {
  id: number;
  origin_unit_key: string;
  origin_unit_name: string;
  dest_unit_key: string;
  dest_unit_name: string;
  origin_iata: string;
  dest_iata: string;
  mode: TravelMode;
  trip_direction: TripDirection;
  pax: number;
  target_date: string;
  one_way_per_pax_idr: number;
  grand_total_idr: number;
  created_at: string;
  snapshot: FlightEstimateCalculateResponse;
}

export interface FlightEstimateHistoryListResponse {
  items: FlightEstimateHistoryItem[];
  total_items: number;
}
