import type { PbnAbkUnitItem, UnitZona } from '../../types';

export interface ProvinceProperties {
  KODE_PROV?: string;
  PROVINSI?: string;
}

export interface RegionPreset {
  key: string;
  label: string;
  lon: number;
  lat: number;
  scale: number;
}

export const REGION_PRESETS: RegionPreset[] = [
  { key: 'all', label: 'Indonesia', lon: 118.0, lat: -2.5, scale: 1 },
  { key: 'sumatera', label: 'Sumatera', lon: 101.5, lat: 0.2, scale: 2.8 },
  { key: 'jawa', label: 'Jawa', lon: 110.0, lat: -7.2, scale: 4.5 },
  { key: 'kalimantan', label: 'Kalimantan', lon: 114.0, lat: 0.2, scale: 3.4 },
  { key: 'sulawesi', label: 'Sulawesi', lon: 121.8, lat: -1.8, scale: 3.8 },
  { key: 'balinusra', label: 'Bali & Nusra', lon: 119.5, lat: -9.2, scale: 4.0 },
  { key: 'malukupapua', label: 'Maluku & Papua', lon: 133.5, lat: -3.2, scale: 2.6 },
];

const REGION_ALIASES: Record<string, readonly string[]> = {
  sumatera: ['sumatera', 'sumatra'],
  jawa: ['jawa'],
  kalimantan: ['kalimantan'],
  sulawesi: ['sulawesi'],
  balinusra: ['bali nustra', 'bali & nustra', 'bali nusra', 'bali & nusra', 'balinusra'],
  malukupapua: ['papamama', 'maluku & papua', 'maluku papua', 'malukupapua'],
};

const PROVINCE_TO_PRESET: Record<string, string> = {
  aceh: 'sumatera',
  'sumatera utara': 'sumatera',
  'sumatera barat': 'sumatera',
  riau: 'sumatera',
  'kepulauan riau': 'sumatera',
  jambi: 'sumatera',
  bengkulu: 'sumatera',
  'sumatera selatan': 'sumatera',
  'bangka belitung': 'sumatera',
  'kepulauan bangka belitung': 'sumatera',
  lampung: 'sumatera',
  banten: 'jawa',
  'dki jakarta': 'jawa',
  'jawa barat': 'jawa',
  'jawa tengah': 'jawa',
  'd.i. yogyakarta': 'jawa',
  'di yogyakarta': 'jawa',
  'jawa timur': 'jawa',
  'kalimantan barat': 'kalimantan',
  'kalimantan tengah': 'kalimantan',
  'kalimantan selatan': 'kalimantan',
  'kalimantan timur': 'kalimantan',
  'kalimantan utara': 'kalimantan',
  'sulawesi utara': 'sulawesi',
  gorontalo: 'sulawesi',
  'sulawesi tengah': 'sulawesi',
  'sulawesi barat': 'sulawesi',
  'sulawesi selatan': 'sulawesi',
  'sulawesi tenggara': 'sulawesi',
  bali: 'balinusra',
  'nusa tenggara barat': 'balinusra',
  'nusa tenggara timur': 'balinusra',
  maluku: 'malukupapua',
  'maluku utara': 'malukupapua',
  papua: 'malukupapua',
  'papua barat': 'malukupapua',
  'papua barat daya': 'malukupapua',
  'papua selatan': 'malukupapua',
  'papua tengah': 'malukupapua',
  'papua pegunungan': 'malukupapua',
};

export function unitMatchesRegionPreset(unit: PbnAbkUnitItem, presetKey: string): boolean {
  if (!presetKey || presetKey === 'all') return true;
  const aliases = REGION_ALIASES[presetKey];
  if (!aliases) return true;
  const reg = (unit.region || '').trim().toLowerCase();
  if (reg) {
    return aliases.includes(reg);
  }
  const prov = (unit.provinsi || '').trim().toLowerCase();
  return prov ? PROVINCE_TO_PRESET[prov] === presetKey : false;
}

export type StandardMode = 'total' | 'staff';
export type HorizonMode = 'current' | 'post_1y';
export type AbkThresholdScheme = 'ideal_range' | 'exact';
export type ThresholdScheme = AbkThresholdScheme | 'zona';
export type StatusKey = 'under' | 'ideal' | 'over' | 'unset';
export type StatusFilter = 'all' | StatusKey;
export type UnitSortMode = 'template' | 'pct_asc' | 'pct_desc';

export type ZonaKey = UnitZona | 'unset';
export type ZonaFilter = 'all' | ZonaKey;

export const UNIT_ZONA_OPTIONS: readonly UnitZona[] = [
  'Perintis',
  'Berkembang',
  'Mapan',
  'Strategis',
];

export const ZONA_COLORS: Record<ZonaKey, string> = {
  Perintis: '#ef4444',
  Berkembang: '#eab308',
  Mapan: '#10b981',
  Strategis: '#3b82f6',
  unset: '#64748b',
};

export const ZONA_LABELS: Record<ZonaKey, string> = {
  Perintis: 'Perintis',
  Berkembang: 'Berkembang',
  Mapan: 'Mapan',
  Strategis: 'Strategis',
  unset: 'Belum Diatur',
};

export const ZONA_BADGE_CLASSES: Record<ZonaKey, string> = {
  Perintis: 'border-red-500/40 bg-red-500/15 text-red-300',
  Berkembang: 'border-yellow-500/40 bg-yellow-500/15 text-yellow-200',
  Mapan: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  Strategis: 'border-blue-500/40 bg-blue-500/15 text-blue-300',
  unset: 'border-slate-700 bg-slate-800/80 text-slate-400',
};

export const ZONA_SORT_ORDER: Record<ZonaKey, number> = {
  Perintis: 0,
  Berkembang: 1,
  Mapan: 2,
  Strategis: 3,
  unset: 4,
};

export function classifyZona(zona: string | null | undefined): ZonaKey {
  if (zona === 'Perintis' || zona === 'Berkembang' || zona === 'Mapan' || zona === 'Strategis') {
    return zona;
  }
  return 'unset';
}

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
