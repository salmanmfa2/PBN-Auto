import type { EstimateTotals, LandFormulaConfig, TripDirection } from '../types';

export const DEFAULT_LAND_FORMULA: LandFormulaConfig = {
  car_base_km: 2,
  car_base_idr: 25_000,
  car_extra_per_km_idr: 15_000,
  car_max_idr: null,
  train_base_idr: 50_000,
  train_exec_per_km_idr: 1_000,
  train_econ_per_km_idr: 600,
  train_max_idr: null,
  road_detour_factor: 1.3,
};

export function isCustomLandFormula(formula: LandFormulaConfig): boolean {
  return (
    formula.car_base_km !== DEFAULT_LAND_FORMULA.car_base_km
    || formula.car_base_idr !== DEFAULT_LAND_FORMULA.car_base_idr
    || formula.car_extra_per_km_idr !== DEFAULT_LAND_FORMULA.car_extra_per_km_idr
    || formula.car_max_idr !== DEFAULT_LAND_FORMULA.car_max_idr
    || formula.train_base_idr !== DEFAULT_LAND_FORMULA.train_base_idr
    || formula.train_exec_per_km_idr !== DEFAULT_LAND_FORMULA.train_exec_per_km_idr
    || formula.train_econ_per_km_idr !== DEFAULT_LAND_FORMULA.train_econ_per_km_idr
    || formula.train_max_idr !== DEFAULT_LAND_FORMULA.train_max_idr
    || formula.road_detour_factor !== DEFAULT_LAND_FORMULA.road_detour_factor
  );
}

const idrFormatter = new Intl.NumberFormat('id-ID');

export function formatIdr(amount: number): string {
  return `Rp ${idrFormatter.format(Math.round(amount))}`;
}

export function formatKm(km: number): string {
  return `~${km.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km`;
}

export function formatDuration(minutes: number | null): string {
  if (minutes === null || minutes <= 0) return '—';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}j`;
  return `${hrs}j ${mins}m`;
}

export function computeDisplayedTotals(
  totals: EstimateTotals,
  direction: TripDirection,
  pax: number,
): {
  perPaxOneWay: number;
  perPaxTwoWay: number;
  perPaxSelected: number;
  grandTotal: number;
  economyPerPaxSelected: number | null;
  economyGrandTotal: number | null;
} {
  const safePax = Math.max(1, Math.min(6, Math.round(pax)));
  const mult = direction === 'two_way' ? 2 : 1;
  const perPaxOneWay = totals.one_way_per_pax_idr;
  const perPaxTwoWay = totals.two_way_per_pax_idr;
  const perPaxSelected = perPaxOneWay * mult;
  const grandTotal = perPaxSelected * safePax;

  const econBase = totals.economy_one_way_per_pax_idr;
  const economyPerPaxSelected = econBase !== null ? econBase * mult : null;
  const economyGrandTotal = economyPerPaxSelected !== null ? economyPerPaxSelected * safePax : null;

  return {
    perPaxOneWay,
    perPaxTwoWay,
    perPaxSelected,
    grandTotal,
    economyPerPaxSelected,
    economyGrandTotal,
  };
}
