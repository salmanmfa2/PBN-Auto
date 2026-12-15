import type {
  PerformanceEmployeeSource,
  PerformanceEmployeeSourceOption,
  PerformanceRecord,
  PerformanceUnitMetrics,
} from '../api/performanceTypes';

export type PerformanceTabId =
  | 'overview'
  | 'units'
  | 'employees'
  | 'mining-skep-nkp';

export const RECORD_PAGE_SIZE = 50;
export const RECORD_ACTION_COLUMN_WIDTH = 84;
export const FILTER_REFRESH_DEBOUNCE_MS = 300;
export const RECORD_SEARCH_DEBOUNCE_MS = 350;

export const PERFORMANCE_TABS: ReadonlyArray<{ id: PerformanceTabId; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'units', label: 'Unit Eselon II' },
  { id: 'employees', label: 'Daftar Pegawai' },
  { id: 'mining-skep-nkp', label: 'Mining PDF SKEP NKP' },
];

export const PERFORMANCE_EMPLOYEE_SOURCES: PerformanceEmployeeSourceOption[] = [
  { value: 'fetch_pbnopen', label: 'Default (fetch_pbnopen)' },
  { value: 'dt_employee_q2_2026', label: 'Q2 2026 (dt_employee_q2_2026)' },
];

export function getPerformanceEmployeeSourceLabel(
  source: PerformanceEmployeeSource,
): string {
  if (source === 'fetch_pbnopen') return 'Default (fetch_pbnopen)';
  const match = /^dt_employee_q([1-4])_(\d{4})$/.exec(source);
  if (match) return `Q${match[1]} ${match[2]} (${source})`;
  return source;
}

export type UnitColumnKey =
  | 'unit'
  | 'employeeCount'
  | 'averageNpk'
  | 'npkMaximal'
  | 'npkMaximalPercentage'
  | 'averageNhk'
  | 'averageNkpAwal'
  | 'averageNko'
  | 'averageNkpPerhitungan'
  | 'nkpAwalExceptional'
  | 'hukdis'
  | 'dampakPelanggaran'
  | 'dampakPerilaku'
  | 'correction'
  | 'correctionPercentage'
  | 'averageCorrection'
  | 'maximumCorrection'
  | 'minimumCorrection'
  | 'averageNkpAkhir'
  | 'nkpAkhirExceptional'
  | 'statusGap'
  | 'compare';

export type UnitSortKey = Exclude<UnitColumnKey, 'unit' | 'compare'>;

export type UnitSortState = {
  key: UnitSortKey;
  direction: 'asc' | 'desc';
} | null;

export type ModuleLoadTaskId = 'dashboard' | 'records' | 'insight';

export type ModuleLoadTask = {
  status: 'loading' | 'complete' | 'failed';
  durationMs: number | null;
  error: string | null;
};

export type ModuleLoadTasks = Record<ModuleLoadTaskId, ModuleLoadTask>;

export type UnitColumnDefinition = {
  key: UnitColumnKey;
  label: string;
  minWidth: number;
  lite: boolean;
  expansionWeight?: number;
  sortValue?: (metrics: PerformanceUnitMetrics) => number | null;
};

function unitCorrectionPercentage(metrics: PerformanceUnitMetrics): number {
  if (metrics.employee_count === 0) return 0;
  return (metrics.correction.count / metrics.employee_count) * 100;
}

export const UNIT_COLUMN_DEFINITIONS: UnitColumnDefinition[] = [
  { key: 'unit', label: 'Unit', minWidth: 180, lite: true, expansionWeight: 0.45 },
  { key: 'employeeCount', label: 'Pegawai', minWidth: 80, lite: true, expansionWeight: 0.05, sortValue: (metrics) => metrics.employee_count },
  { key: 'averageNpk', label: 'Rata-rata NPK', minWidth: 100, lite: true, expansionWeight: 0.05, sortValue: (metrics) => metrics.average_npk },
  { key: 'npkMaximal', label: 'NPK Maksimal', minWidth: 125, lite: false, sortValue: (metrics) => metrics.npk_maksimal_count },
  { key: 'npkMaximalPercentage', label: 'NPK Maksimal (%)', minWidth: 145, lite: true, expansionWeight: 0.1, sortValue: (metrics) => metrics.npk_maksimal_percentage },
  { key: 'averageNhk', label: 'Rata-rata NHK', minWidth: 100, lite: false, expansionWeight: 0.05, sortValue: (metrics) => metrics.average_nhk },
  { key: 'averageNkpAwal', label: 'Rata-rata NKP Awal', minWidth: 120, lite: false, sortValue: (metrics) => metrics.average_nkp_awal },
  { key: 'averageNko', label: 'Rata-rata NKO', minWidth: 120, lite: false, sortValue: (metrics) => metrics.average_nko },
  { key: 'averageNkpPerhitungan', label: 'Rata-rata NKP Perhitungan', minWidth: 150, lite: false, sortValue: (metrics) => metrics.average_nkp_perhitungan },
  { key: 'nkpAwalExceptional', label: 'NKP Perhitungan Sangat Istimewa', minWidth: 190, lite: false, sortValue: (metrics) => metrics.nkp_perhitungan_sangat_istimewa_count },
  { key: 'hukdis', label: 'Hukdis', minWidth: 80, lite: false, sortValue: (metrics) => metrics.hukdis_count },
  { key: 'dampakPelanggaran', label: 'Dampak Pelanggaran', minWidth: 145, lite: false, sortValue: (metrics) => metrics.dampak_pelanggaran_count },
  { key: 'dampakPerilaku', label: 'Dampak Perilaku', minWidth: 135, lite: false, sortValue: (metrics) => metrics.dampak_perilaku_count },
  { key: 'correction', label: 'Koreksi (+/−)', minWidth: 160, lite: true, expansionWeight: 0.2, sortValue: (metrics) => metrics.correction.count },
  { key: 'correctionPercentage', label: 'Pemberian Koreksi (%)', minWidth: 155, lite: true, expansionWeight: 0.1, sortValue: (metrics) => unitCorrectionPercentage(metrics) },
  { key: 'averageCorrection', label: 'Rata-rata Koreksi', minWidth: 120, lite: false, sortValue: (metrics) => metrics.correction.average },
  { key: 'maximumCorrection', label: 'Maks. Koreksi', minWidth: 100, lite: false, sortValue: (metrics) => metrics.correction.maximum },
  { key: 'minimumCorrection', label: 'Min. Koreksi', minWidth: 100, lite: false, sortValue: (metrics) => metrics.correction.minimum },
  { key: 'averageNkpAkhir', label: 'Rata-rata NKP Akhir', minWidth: 140, lite: false, expansionWeight: 0.1, sortValue: (metrics) => metrics.average_nkp_akhir },
  { key: 'nkpAkhirExceptional', label: 'NKP Akhir Sangat Istimewa', minWidth: 180, lite: true, expansionWeight: 0.1, sortValue: (metrics) => metrics.nkp_akhir_sangat_istimewa_count },
  { key: 'statusGap', label: 'Gap Status', minWidth: 90, lite: true, sortValue: (metrics) => metrics.status_gap_count },
  { key: 'compare', label: 'Bandingkan', minWidth: 90, lite: true, expansionWeight: 0.05 },
];

export const RECORD_COLUMNS = [
  { key: 'nama', label: 'Nama' },
  { key: 'nip', label: 'NIP' },
  { key: 'unit_eselon_ii', label: 'Unit Eselon II' },
  { key: 'unit_eselon_iii', label: 'Unit Eselon III' },
  { key: 'unit_eselon_iv', label: 'Unit Eselon IV' },
  { key: 'eselon', label: 'Eselon' },
  { key: 'nhk', label: 'NHK' },
  { key: 'npk', label: 'NPK' },
  { key: 'nhk_kalibrasi', label: 'NHK Kalibrasi' },
  { key: 'npk_kalibrasi', label: 'NPK Kalibrasi' },
  { key: 'nkp_awal', label: 'NKP Awal' },
  { key: 'rating_hasil_kerja_awal', label: 'Rating Hasil Kerja Awal' },
  { key: 'rating_perilaku_kerja_awal', label: 'Rating Perilaku Kerja Awal' },
  { key: 'predikat_kinerja_awal', label: 'Predikat Kinerja Awal' },
  { key: 'nilai_hukuman_disiplin', label: 'Nilai Hukuman Disiplin' },
  { key: 'nilai_dampak_pelanggaran_disiplin', label: 'Nilai Dampak Pelanggaran Disiplin' },
  { key: 'nilai_dampak_perilaku', label: 'Nilai Dampak Perilaku' },
  { key: 'nilai_koreksi', label: 'Nilai Koreksi' },
  { key: 'nko', label: 'NKO' },
  { key: 'formula_used', label: 'Formula Used' },
  { key: 'nkp_perhitungan', label: 'NKP Perhitungan' },
  { key: 'status_nkp_perhitungan', label: 'Status NKP Perhitungan' },
  { key: 'nkp_akhir', label: 'NKP Akhir' },
  { key: 'rating_hasil_kerja', label: 'Rating Hasil Kerja' },
  { key: 'rating_perilaku_kerja', label: 'Rating Perilaku Kerja' },
  { key: 'predikat_kinerja', label: 'Predikat Kinerja' },
  { key: 'status', label: 'Status' },
] as const satisfies ReadonlyArray<{
  key: keyof PerformanceRecord;
  label: string;
}>;

export type UnitColumnWidths = Record<UnitColumnKey, number>;
export type RecordColumnKey = (typeof RECORD_COLUMNS)[number]['key'];
export type RecordColumnWidths = Record<RecordColumnKey, number>;

export const UNIT_COLUMN_WIDTHS_STORAGE_KEY = 'pbn.performance.unit-column-widths';
export const MAX_UNIT_COLUMN_WIDTH = 640;
export const RECORD_COLUMN_WIDTH_MIN = 72;
export const RECORD_COLUMN_WIDTH_MAX = 640;

export const DEFAULT_UNIT_COLUMN_WIDTHS: UnitColumnWidths = {
  unit: 250,
  employeeCount: 80,
  averageNpk: 100,
  npkMaximal: 125,
  npkMaximalPercentage: 145,
  averageNhk: 100,
  averageNkpAwal: 130,
  averageNko: 120,
  averageNkpPerhitungan: 150,
  nkpAwalExceptional: 190,
  hukdis: 80,
  dampakPelanggaran: 145,
  dampakPerilaku: 135,
  correction: 165,
  correctionPercentage: 160,
  averageCorrection: 120,
  maximumCorrection: 100,
  minimumCorrection: 100,
  averageNkpAkhir: 140,
  nkpAkhirExceptional: 180,
  statusGap: 100,
  compare: 90,
};

export const DEFAULT_RECORD_COLUMN_WIDTHS: RecordColumnWidths = {
  nama: 220,
  nip: 160,
  unit_eselon_ii: 220,
  unit_eselon_iii: 220,
  unit_eselon_iv: 180,
  eselon: 90,
  nhk: 90,
  npk: 90,
  nhk_kalibrasi: 120,
  npk_kalibrasi: 120,
  formula_used: 110,
  nkp_awal: 110,
  rating_hasil_kerja_awal: 220,
  rating_perilaku_kerja_awal: 220,
  predikat_kinerja_awal: 180,
  nilai_hukuman_disiplin: 150,
  nilai_dampak_pelanggaran_disiplin: 190,
  nilai_dampak_perilaku: 160,
  nilai_koreksi: 120,
  nko: 90,
  nkp_perhitungan: 150,
  status_nkp_perhitungan: 180,
  nkp_akhir: 120,
  rating_hasil_kerja: 200,
  rating_perilaku_kerja: 200,
  predikat_kinerja: 170,
  status: 130,
};

export const RECORD_LITE_COLUMNS = new Set<keyof PerformanceRecord>([
  'nama',
  'npk',
  'unit_eselon_ii',
  'eselon',
  'nkp_awal',
  'nilai_koreksi',
  'nko',
  'formula_used',
  'nkp_perhitungan',
  'status_nkp_perhitungan',
  'nkp_akhir',
  'status',
]);

export const NUMERIC_RECORD_COLUMNS = new Set<keyof PerformanceRecord>([
  'nhk',
  'npk',
  'nhk_kalibrasi',
  'npk_kalibrasi',
  'nkp_awal',
  'nilai_hukuman_disiplin',
  'nilai_dampak_pelanggaran_disiplin',
  'nilai_dampak_perilaku',
  'nilai_koreksi',
  'nko',
  'nkp_perhitungan',
  'nkp_akhir',
]);

export const INITIAL_MODULE_LOAD_TASKS: ModuleLoadTasks = {
  dashboard: { status: 'loading', durationMs: null, error: null },
  records: { status: 'loading', durationMs: null, error: null },
  insight: { status: 'loading', durationMs: null, error: null },
};

export const MODULE_LOAD_TASK_LABELS: Array<{ id: ModuleLoadTaskId; label: string }> = [
  { id: 'dashboard', label: 'Dashboard dan filter Overview' },
  { id: 'records', label: 'Daftar Pegawai dan filter' },
  { id: 'insight', label: 'Insight' },
];
