export type PerformanceGroupBy = 'overall' | 'unit_eselon_ii' | 'eselon_level' | 'unit_and_eselon';

export interface PerformanceDatasetStatus {
  period: string;
  row_count: number;
  revision: number;
  employee_source: PerformanceEmployeeSource;
  uploaded_at: string;
  uploaded_by_user: string;
  uploaded_by_name: string;
}

export interface PerformancePeriodOption {
  period: string;
  row_count: number;
}

export type PerformanceEmployeeSource = string;

export interface PerformanceEmployeeSourceOption {
  value: PerformanceEmployeeSource;
  label: string;
}

export interface LegacyDatabaseUploadPreview {
  filename?: string;
  period: string;
  source_table: string;
  employee_table: string;
  columns: string[];
  row_count: number;
  source_table_exists: boolean;
  employee_table_exists: boolean;
}

export interface LegacyDatabaseUploadResult {
  message?: string;
  period: string;
  source_table: string;
  employee_table: string;
  row_count: number;
  inserted_count: number;
  updated_count: number;
  deleted_count: number;
}

export interface PerformanceUploadValidation {
  period: string;
  row_count: number;
  unidentified_count: number;
  normalized_penalty_count: number;
}

export interface PerformanceCorrectionSourceYear {
  year: number;
  available_tw: number[];
}

export interface PerformanceCorrectionSourceRow {
  form_id: string;
  id_unit: string;
  submitted_at: string | null;
}

export interface PerformanceCorrectionConflictCandidate {
  value: string;
  sources: PerformanceCorrectionSourceRow[];
}

export interface PerformanceCorrectionConflict {
  nip: string;
  employee_name: string | null;
  existing_value: number | null;
  candidates: PerformanceCorrectionConflictCandidate[];
}

export interface PerformanceCorrectionPreviewChange {
  nip: string;
  employee_name: string;
  existing_value: number | null;
  pride_value: number | null;
  is_conflict: boolean;
}

export interface PerformanceCorrectionSyncPreview {
  period: string;
  source_year: number;
  source_tw: number;
  row_count: number;
  source_row_count: number;
  source_nip_count: number;
  matched_count: number;
  unmatched_count: number;
  duplicate_nip_group_count: number;
  ignored_unit_row_count: number;
  source_only_nip_count: number;
  conflicts: PerformanceCorrectionConflict[];
  changed_rows: PerformanceCorrectionPreviewChange[];
}

export interface PerformanceCorrectionSyncResult extends PerformanceCorrectionSyncPreview {
  resolved_conflict_count: number;
}

export interface PerformanceCorrectionEditRequest {
  period: string;
  nip: string;
  nilai_koreksi: number;
}

export interface PerformanceCorrectionEditResult {
  period: string;
  nip: string;
  nilai_koreksi: number | null;
  nkp_perhitungan?: number | null;
  status_nkp_perhitungan?: string | null;
  nkp_akhir: number | null;
  status: string;
  changed: boolean;
}

export interface PerformanceCorrectionBatchResult {
  period: string;
  input_count: number;
  updated_count: number;
  unchanged_count: number;
}

export interface PerformanceCorrectionEditLog {
  id: number;
  period: string;
  nip: string;
  employee_name: string;
  old_value: number | null;
  new_value: number;
  edited_by_user: string;
  edited_by_name: string;
  edited_at: string;
}

export interface PerformanceCorrectionEditLogPage {
  page: number;
  page_size: number;
  total: number;
  records: PerformanceCorrectionEditLog[];
}

export interface PerformanceHistogramBin {
  start: number;
  end: number;
  label: string;
  count: number;
}

export interface PerformanceCorrectionStats {
  count: number;
  positive_count: number;
  negative_count: number;
  average: number | null;
  minimum: number | null;
  maximum: number | null;
}

export interface PerformanceMetricComparison {
  current: number | null;
  previous: number | null;
  delta: number | null;
  percentage_change: number | null;
}

export interface PerformanceAnalysisGroup {
  label: string;
  employee_count: number;
  npk_maksimal_count?: number;
  npk_maksimal_percentage?: number;
  hukdis_count: number;
  dampak_pelanggaran_count: number;
  dampak_perilaku_count: number;
  correction: PerformanceCorrectionStats;
  histogram: PerformanceHistogramBin[];
  status_counts: Record<string, number>;
}

export interface PerformanceAnalysisResponse {
  dataset: PerformanceDatasetStatus | null;
  group_by: PerformanceGroupBy;
  total_employees: number;
  groups: PerformanceAnalysisGroup[];
}

export interface PerformanceUnitMetrics {
  label: string;
  unit_kerja_id: number | null;
  nkp_awal_status_counts: Record<string, number>;
  nkp_perhitungan_status_counts: Record<string, number>;
  nkp_akhir_status_counts: Record<string, number>;
  employee_count: number;
  average_npk: number | null;
  npk_maksimal_count: number;
  npk_maksimal_percentage: number;
  average_nhk: number | null;
  average_nkp_awal: number | null;
  average_nko: number | null;
  average_nkp_perhitungan: number | null;
  nkp_perhitungan_sangat_istimewa_count: number;
  nkp_perhitungan_sangat_istimewa_percentage: number;
  hukdis_count: number;
  dampak_pelanggaran_count: number;
  dampak_perilaku_count: number;
  correction: PerformanceCorrectionStats;
  correction_percentage: number;
  average_nkp_akhir: number | null;
  nkp_akhir_sangat_istimewa_count: number;
  nkp_akhir_sangat_istimewa_percentage: number;
  status_gap_count: number;
  comparison: Record<string, PerformanceMetricComparison>;
}

export type PerformanceUnitEselonIVSummary = PerformanceUnitMetrics;

export interface PerformanceUnitEselonIIISummary extends PerformanceUnitMetrics {
  children: PerformanceUnitEselonIVSummary[];
}

export interface PerformanceUnitSummary extends PerformanceUnitMetrics {
  children: PerformanceUnitEselonIIISummary[];
}

export interface PerformanceOverviewUnitSangatIstimewa {
  label: string;
  employee_count: number;
  sangat_istimewa_count: number;
  sangat_istimewa_percentage: number;
  nkp_perhitungan_sangat_istimewa_count?: number;
  nkp_perhitungan_sangat_istimewa_percentage?: number;
  previous_employee_count: number | null;
  previous_sangat_istimewa_count: number | null;
  previous_sangat_istimewa_percentage: number | null;
}

export interface PerformanceOverviewUnitNpkMaksimal {
  label: string;
  employee_count: number;
  npk_maksimal_count: number;
  npk_maksimal_percentage: number;
}

export interface PerformanceDashboardResponse {
  dataset: PerformanceDatasetStatus | null;
  previous_period: string | null;
  available_periods: PerformancePeriodOption[];
  total_employees: number;
  unit_eselon_ii_options: string[];
  unit_eselon_iii_options: string[];
  unit_eselon_iv_options: string[];
  eselon_options: string[];
  unit_eselon_options: string[];
  overview: PerformanceAnalysisGroup;
  overview_previous: PerformanceAnalysisGroup | null;
  overview_comparison: Record<string, PerformanceMetricComparison>;
  overview_unit_sangat_istimewa?: PerformanceOverviewUnitSangatIstimewa[];
  overview_unit_npk_maksimal?: PerformanceOverviewUnitNpkMaksimal[];
  units: PerformanceUnitSummary[];
}

export interface PerformanceUnitComparisonResponse {
  label: string;
  period: string | null;
  previous_period: string | null;
  comparison: Record<string, PerformanceMetricComparison>;
}

export interface PerformanceInsight {
  content: string;
  updated_at: string | null;
  updated_by_name: string | null;
}

export interface PerformanceRecord {
  nama: string;
  nip: string;
  unit_eselon_ii: string;
  unit_eselon_iii: string;
  unit_eselon_iv: string;
  eselon: string;
  unit_kerja_id?: number | null;
  nhk: number | null;
  npk: number | null;
  nhk_kalibrasi: number | null;
  npk_kalibrasi: number | null;
  nkp_awal: number | null;
  rating_hasil_kerja_awal: string | null;
  rating_perilaku_kerja_awal: string | null;
  predikat_kinerja_awal: string | null;
  nilai_hukuman_disiplin: number | null;
  nilai_dampak_pelanggaran_disiplin: number | null;
  nilai_dampak_perilaku: number | null;
  nilai_koreksi: number | null;
  nko: number | null;
  nkp_perhitungan: number | null;
  status_nkp_perhitungan: string;
  formula_used: '70:30' | '90:10' | '50:50';
  nkp_akhir: number | null;
  rating_hasil_kerja: string | null;
  rating_perilaku_kerja: string | null;
  predikat_kinerja: string | null;
  status: string;
}

export type PerformanceFormula = '70:30' | '90:10' | '50:50';
export type PerformanceRecordSourceMode = 'reference' | 'manual';
export type PerformanceRecordMutationRequest = Omit<
  PerformanceRecord,
  'nkp_perhitungan' | 'status_nkp_perhitungan' | 'nkp_akhir' | 'status'
> & {
  period: string;
  source_mode: PerformanceRecordSourceMode;
};

export interface PerformanceRecordMutationResponse {
  period: string;
  record: PerformanceRecord;
  changed: boolean;
}

export interface PerformanceReferenceEmployee {
  period: string;
  employee_source: PerformanceEmployeeSource;
  nip: string;
  nama: string;
  unit_eselon_ii: string;
  unit_eselon_iii: string;
  unit_eselon_iv: string;
  eselon: string;
  unit_kerja_id: number | null;
}

export interface PerformanceFormulaRestoreResult {
  period: string;
  record_count: number;
  changed_count: number;
}

export interface PerformanceRecordAuditEntry {
  id: number;
  period: string;
  nip: string;
  old_nip: string | null;
  action: 'created' | 'updated' | 'formula_reset' | 'resync_calculated';
  changes: Record<string, { old: unknown; new: unknown }>;
  changed_by_user: string;
  changed_by_name: string;
  changed_at: string;
}

export interface PerformanceRecordsResponse {
  period: string | null;
  page: number;
  page_size: number;
  total: number;
  records: PerformanceRecord[];
  filter_options: Partial<Record<keyof PerformanceRecord, string[]>>;
  numeric_ranges: Partial<Record<keyof PerformanceRecord, [number | null, number | null]>>;
}

export interface PerformanceRecordFilterOptions {
  filter_options: Partial<Record<keyof PerformanceRecord, string[]>>;
}

export interface WildcardCompareDifference {
  field: string;
  label: string;
  current: string;
  uploaded: string;
}

export interface WildcardCompareRow {
  nip: string;
  nama: string;
  differences: WildcardCompareDifference[];
}

export interface WildcardCompareResponse {
  period: string;
  matched_count: number;
  difference_count: number;
  differences: WildcardCompareRow[];
}

export interface PerformanceReportKpiSummary {
  employee_count: number;
  average_npk: number | null;
  average_nkp_awal: number | null;
  average_nkp_perhitungan: number | null;
  average_nkp_akhir: number | null;
  comparison: Record<string, PerformanceMetricComparison>;
}

export interface PerformanceReportStatusRow {
  status: string;
  previous_count: number | null;
  previous_percentage: number | null;
  before_correction_count: number;
  before_correction_percentage: number;
  current_count: number;
  current_percentage: number;
  delta_vs_previous_pp: number | null;
}

export interface PerformanceReportTopCorrectedUnit {
  label: string;
  employee_count: number;
  correction_count: number;
  correction_percentage: number;
}

export interface PerformanceReportCorrectionSummary {
  count: number;
  percentage: number;
  positive_count: number;
  negative_count: number;
  upgraded_to_sangat_istimewa_count: number;
  downgraded_from_sangat_istimewa_count: number;
  top_corrected_units: PerformanceReportTopCorrectedUnit[];
}

export interface PerformanceReportGovernanceSummary {
  hukdis_count: number;
  hukdis_delta: number | null;
  dampak_pelanggaran_count: number;
  dampak_pelanggaran_delta: number | null;
  dampak_perilaku_count: number;
  dampak_perilaku_delta: number | null;
}

export interface PerformanceReportEselonItem {
  eselon: string;
  employee_count: number;
  average_nkp_akhir: number | null;
  sangat_istimewa_count: number;
  sangat_istimewa_percentage: number;
}

export interface PerformanceReportSummaryResponse {
  period: string;
  quarter: string;
  year: string;
  previous_period: string | null;
  unit_eselon_ii_filter: string[];
  eselon_filter: string[];
  unit_label: string;
  eselon_label: string;
  has_custom_units: boolean;
  kpi: PerformanceReportKpiSummary;
  status_rows: PerformanceReportStatusRow[];
  correction: PerformanceReportCorrectionSummary;
  governance: PerformanceReportGovernanceSummary;
  npk_maksimal_top5: PerformanceOverviewUnitNpkMaksimal[];
  npk_maksimal_lowest5: PerformanceOverviewUnitNpkMaksimal[];
  unit_sangat_istimewa: PerformanceOverviewUnitSangatIstimewa[];
  eselon_summary: PerformanceReportEselonItem[];
  generated_by: string;
  generated_at: string;
}
