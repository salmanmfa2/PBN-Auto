export const SIDEBAR_DEFAULT_WIDTH = 304;
export const SIDEBAR_MIN_WIDTH = 264;
export const SIDEBAR_MAX_WIDTH = 560;

export const AUTO_CLEAN_OPTIONS = [
  'PBN Open',
  'PBN Open + Edu',
  'PBN Open + Edu + HB',
  'Sitasi Pelaksana',
  'Sitasi Es.IV',
  'Sitasi Es.III',
] as const;

export const APPLICABLE_CLEAN_MODES = [
  'PBN Open',
  'PBN Open + Edu',
  'PBN Open + Edu + HB',
  'Sitasi Es.IV',
  'Sitasi Es.III',
] as const;

export interface StagedPowerPoint {
  id: number;
  label: string;
  file: Blob;
}
