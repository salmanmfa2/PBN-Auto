import type { PbnAbkUnitItem } from '../../types';

export type StandardMode = 'total' | 'staff';
export type HorizonMode = 'current' | 'post_1y';
export type ThresholdScheme = 'ideal_range' | 'exact';
export type StatusKey = 'under' | 'ideal' | 'over' | 'unset';
export type StatusFilter = 'all' | StatusKey;
export type UnitSortMode = 'template' | 'pct_asc' | 'pct_desc';

export const STATUS_COLORS: Record<StatusKey, string> = {
  under: '#f43f5e',
  ideal: '#f59e0b',
  over: '#10b981',
  unset: '#64748b',
};

export function computeMetric(unit: PbnAbkUnitItem, mode: StandardMode, horizon: HorizonMode) {
  const baseBez = mode === 'total' ? unit.total_bezetting : unit.staff_bezetting;
  const retiring = mode === 'total' ? unit.retiring_1y_total : unit.retiring_1y_staff;
  const bezetting = horizon === 'current' ? baseBez : Math.max(0, baseBez - retiring);
  const standard = mode === 'total' ? unit.total_standard : unit.staff_standard;
  const pct = standard && standard > 0 ? Math.round((bezetting * 1000) / standard) / 10 : null;
  const gap = standard !== null ? bezetting - standard : null;
  return { bezetting, standard, pct, gap, retiring };
}

export function classifyStatus(
  bezetting: number,
  standard: number | null,
  pct: number | null,
  scheme: ThresholdScheme,
): StatusKey {
  if (standard === null || standard <= 0 || pct === null) return 'unset';
  if (scheme === 'exact') {
    if (bezetting < standard) return 'under';
    if (bezetting === standard) return 'ideal';
    return 'over';
  }
  if (pct < 75) return 'under';
  if (pct <= 125) return 'ideal';
  return 'over';
}

export function getSchemeLabels(scheme: ThresholdScheme): Record<StatusKey, string> {
  if (scheme === 'exact') {
    return {
      under: 'Kurang (<100%)',
      ideal: 'Tepat Standar (100%)',
      over: 'Berlebih (>100%)',
      unset: 'Belum Diatur',
    };
  }
  return {
    under: 'Kurang (<75%)',
    ideal: 'Ideal (75–125%)',
    over: 'Berlebih (>125%)',
    unset: 'Belum Diatur',
  };
}
