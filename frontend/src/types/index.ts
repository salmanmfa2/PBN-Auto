// ─── Dataset Types ─────────────────────────────────────────────────────────

export interface SheetPreview {
  name: string;
  columns: string[];
  rows: Record<string, unknown>[];
  row_count: number;
  column_count: number;
}

export interface DatasetPreview {
  dataset_id: string;
  selected_sheet: string;
  sheets: SheetPreview[];
  columns: string[];
  rows: Record<string, unknown>[];
  row_count: number;
  column_count: number;
  cleaning_warnings?: string[];
}

export interface StoredDatasetRun {
  dataset_id: string;
  run_name: string;
  original_filename: string;
  latest_version: number;
  updated_at: string;
}

export type PltPlhStatus = 'Inaktif' | 'Aktif' | 'Mendekati 6 Bulan' | 'Lebih dari 6 Bulan';

export interface PltPlhMonitoringRecord {
  id: number;
  jabatan_kosong: string;
  pejabat_pengganti: string;
  pejabat_pengganti_nip: string | null;
  jabatan_definitif_pengganti: string;
  nomor_surat: string;
  tmt: string;
  masa_kerja_tahun: number;
  masa_kerja_bulan: number;
  masa_kerja: string;
  status: PltPlhStatus;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PltPlhRecordFields {
  jabatan_kosong: string;
  pejabat_pengganti: string;
  pejabat_pengganti_nip: string | null;
  jabatan_definitif_pengganti: string;
  nomor_surat: string;
  tmt: string;
}

export interface PltPlhEmployeeOption {
  nip: string;
  nama: string;
  jabatan_definitif_pengganti: string;
}

export type MpkCluster = 'Mutasi' | 'Kinerja' | 'Grading' | 'Research' | 'IT' | 'Other';
export type MpkDocumentStatus = 'Active' | 'Archived';
export type MpkDocumentStatusFilter = 'active' | 'archived' | 'all';

export interface MpkDocumentRecord {
  id: number;
  base_document_id: number | null;
  root_document_id: number;
  name: string;
  description: string | null;
  cluster: MpkCluster;
  custom_cluster: string | null;
  cluster_display: string;
  document_url: string;
  has_document_password: boolean;
  high_security_encryption: boolean;
  last_updated: string;
  version_number: number;
  version_label: string;
  status: MpkDocumentStatus;
  created_by_user: string;
  created_by_name: string;
  updated_by_user: string | null;
  updated_by_name: string | null;
  created_at: string;
  updated_at: string;
  duplicate_warning: boolean;
}

export interface MpkDocumentFields {
  name: string;
  description: string;
  cluster: MpkCluster;
  custom_cluster: string;
  document_url: string;
  document_password: string;
  document_password_confirm: string;
  high_security_encryption: boolean;
  current_password: string;
  last_updated: string;
}

export interface MpkDocumentVersionFields {
  source_document_id: number;
  document_url: string;
  password: string;
  last_updated: string;
}

export interface MpkDocumentListResponse {
  records: MpkDocumentRecord[];
  total: number;
  page: number;
  page_size: number;
  fixed_clusters: MpkCluster[];
  custom_clusters: string[];
}

export type AuthLevel = 1 | 2 | 3 | 4 | 5;
export type AssignableAuthLevel = AuthLevel;

export interface AuthUser {
  user: string;
  name: string;
  auth_level: AuthLevel;
  is_active: boolean;
  created_at: string;
}

export type MenuAccessKey =
  | 'analytics'
  | 'insights-beta'
  | 'analisis-kinerja'
  | 'analisis-mutasi'
  | 'penyusunan-kandidat'
  | 'fragment-petikan'
  | 'plt-plh'
  | 'nd-undangan'
  | 'progress-bahan'
  | 'simulasi-mutasi'
  | 'summary-pdf-groq'
  | 'admin';

export interface MenuAccessPolicy {
  menu_key: MenuAccessKey;
  view_level: number;
  edit_level: number;
}

export type MutationEselonChoice = 'Administrator' | 'Pengawas';

export interface MutationWorkspace {
  id: string;
  eselon_choice: MutationEselonChoice;
  title: string;
  description: string;
  tmt: string | null;
  status: 'Aktif' | 'Inaktif';
  dataset_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface MutationWorkspaceDatasetState {
  raw_preview: DatasetPreview;
  preview: DatasetPreview;
  auto_clean_mode: string | null;
}

export type MutationCategory =
  | 'Mutasi'
  | 'Perpindahan dari Fungsional'
  | 'Promosi'
  | 'Demosi';

export interface MutationCategorySelection {
  row_index: number;
  category: MutationCategory | null;
}

export interface MutationLookupEmployee {
  nip: string;
  nama: string;
  jabatan: string;
  unit_eselon_ii: string;
  unit_eselon_iii: string;
  unit_eselon_iv: string;
  eselon: string;
  unit_kerja_id?: number | null;
  eselon_id: number | null;
  kategori: MutationCategory | null;
  masa_jabatan: string | null;
}

export interface MutationLookupResponse {
  matched_count: number;
  unmatched_count: number;
  invalid_count: number;
  matches: Record<string, MutationLookupEmployee>;
}

export interface MutationWorkspaceDatasetAnalysis extends MutationLookupResponse {
  preview: DatasetPreview;
}

export interface MutationTalentFinderOption {
  id: number;
  label: string;
}

export interface MutationTalentFinderFilterOptions {
  eselon: MutationTalentFinderOption[];
  rumpun: MutationTalentFinderOption[];
}

export interface MutationTalentFinderSearchRequest {
  eselon_ids: number[];
  name: string;
  rumpun_ids: number[];
  page: number;
  page_size: number;
  sort_by: MutationTalentFinderSortField;
  sort_order: 'asc' | 'desc';
}

export type MutationTalentFinderSortField =
  | 'nama'
  | 'eselon'
  | 'usia'
  | 'jabatan'
  | 'pendidikan'
  | 'jurusan'
  | 'universitas'
  | 'homebase'
  | 'lama_jabatan'
  | 'lama_eselon';

export interface MutationTalentFinderCountResponse {
  total: number;
}

export interface MutationTalentFinderEmployee {
  employee_id: number;
  nama: string;
  eselon: string;
  usia: number | null;
  jabatan: string;
  pendidikan: string;
  jurusan: string;
  universitas: string;
  lama_eselon: string | null;
  lama_jabatan: string | null;
  homebase: string;
}

export interface MutationTalentFinderSearchResponse {
  total: number;
  page: number;
  page_size: number;
  employees: MutationTalentFinderEmployee[];
}

export type CandidatePreparationPriority = 'high' | 'med' | 'low';
export type CandidatePreparationOutputStyle = 'Single' | 'Batch';

export interface CandidatePreparationWorkspace {
  id: string;
  workspace_name: string;
  target_jabatan: string;
  date: string;
  priority: CandidatePreparationPriority;
  output_style: CandidatePreparationOutputStyle;
  created_at: string;
  updated_at: string;
}

export interface CandidatePreparationWorkspacePayload {
  workspace_name: string;
  target_jabatan: string;
  date: string;
  priority: CandidatePreparationPriority;
  output_style: CandidatePreparationOutputStyle;
}

export interface CandidatePreparationCandidate {
  employee_id: number;
  sort_order: number;
  consideration: string;
  nip: string;
  nama: string;
  eselon_id: number | null;
  eselon: string;
  jabatan: string;
  unit_eselon_ii: string;
  unit_eselon_iii: string;
  gol: string;
  pangkat: string;
  pendidikan: string;
  jurusan: string;
  universitas: string;
  tmt_jabatan: string;
  tanggal_lahir: string;
  riwayat_jabatan: string;
}

export interface CandidatePreparationCandidateUpdatePayload {
  consideration: string;
  nip: string;
  nama: string;
  eselon_id: number | null;
  eselon: string;
  jabatan: string;
  unit_eselon_ii: string;
  unit_eselon_iii: string;
  gol: string;
  pangkat: string;
  pendidikan: string;
  jurusan: string;
  universitas: string;
  tmt_jabatan: string;
  tanggal_lahir: string;
  riwayat_jabatan: string;
}

export interface AuthSessionResponse {
  token: string;
  user: AuthUser;
  expires_at: string;
}

export type ThemeName = 'default' | 'dark' | 'light';
export type LandingUiName = 'legacy' | 'alternative';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatResponse {
  message: string;
}

export interface PdfSummaryResponse {
  filename: string;
  page_count: number;
  extracted_char_count: number;
  chunk_count: number;
  summary: string;
}

export const FEEDBACK_MENU_OPTIONS = [
  'Overall',
  'PBN Analytics',
  'Insight Hub',
  'Analisis Kinerja DJPb',
  'Analisis Mutasi/Promosi',
  'Penyusunan Kandidat',
  'Manajemen Plt./Plh.',
  'Generate ND Undangan Pelantikan',
  'Bahan Pendukung MPK',
  'Simulasi Mutasi',
  'Summary PDF by Groq',
  'Admin',
] as const;

export type FeedbackMenu = typeof FEEDBACK_MENU_OPTIONS[number];

export interface FeedbackSubmitPayload {
  menu: FeedbackMenu;
  feedback: string;
}

export interface UserFeedback {
  id: number;
  submitted_by: string | null;
  menu: FeedbackMenu;
  feedback: string;
  created_at: string;
}

export interface AuthRegistrationPayload {
  user: string;
  name: string;
  password: string;
}

export interface AdminUserPayload extends AuthRegistrationPayload {
  auth_level: AssignableAuthLevel;
}

export interface AdminUserUpdatePayload {
  name: string;
  auth_level: AssignableAuthLevel;
  password?: string;
  is_active: boolean;
}

export interface PbnOpenCsvValidation {
  filename: string;
  columns: string[];
  row_count: number;
}

export interface PbnOpenDataSourceSyncStatus {
  last_synced_at: string | null;
  synced_by_user: string | null;
  synced_by_name: string | null;
}

export type DatabaseMaintenanceOperation = 'replace' | 'sync' | 'reference';

export interface DatabaseMaintenanceTarget {
  key: string;
  table_name: string;
  label: string;
  operation: DatabaseMaintenanceOperation;
  source_table: string | null;
}

export interface DatabaseMaintenancePreview {
  target_key: string;
  table_name: string;
  operation: DatabaseMaintenanceOperation;
  filename?: string;
  source_table?: string | null;
  columns?: string[];
  row_count: number;
  current_row_count: number;
  inserted_count: number;
  updated_count: number;
  deleted_count: number;
}

export interface DatabaseMaintenanceResult {
  message?: string;
  row_count: number;
  inserted_count: number;
  updated_count: number;
  deleted_count: number;
}

export type * from '../features/performance/api/performanceTypes';

export interface CleaningMethodRecommendation {
  dataset_id: string;
  sheet_name: string;
  recommended_mode: string | null;
  template_name: string | null;
  confidence: 'high' | 'ambiguous' | 'none';
  reason: string;
}

export type UnitZona = 'Perintis' | 'Berkembang' | 'Mapan' | 'Strategis';

export interface PbnDashboardFilters {
  age_min?: number;
  age_max?: number;
  tenure_min?: number;
  tenure_max?: number;
  name?: string;
  eselon: string[];
  education: string[];
  region: string[];
  unit: string[];
  rumpun: string[];
  zona?: string[];
  unit_region?: string[];
}

export interface PbnDashboardCount {
  label: string;
  count: number;
  percentage: number;
}

export interface PbnRetirementBreakdownItem {
  label: string;
  count: number;
}

export interface PbnRetirementHorizon {
  months: number;
  label: string;
  total: number;
  by_eselon: PbnRetirementBreakdownItem[];
  top_units: PbnRetirementBreakdownItem[];
}

export interface PbnDashboardResponse {
  dataset_id: string;
  sheet_name: string;
  total_employees: number;
  retirement_count: number;
  retirement_forecast?: PbnRetirementHorizon[];
  rotation_count?: number;
  tenure_distribution?: PbnDashboardCount[];
  sex_distribution: PbnDashboardCount[];
  age_group_distribution: PbnDashboardCount[];
  region_distribution: PbnDashboardCount[];
  education_level_distribution: PbnDashboardCount[];
  education_group_distribution: PbnDashboardCount[];
  unit_distribution: PbnDashboardCount[];
  religion_distribution: PbnDashboardCount[];
  available_filters: {
    age: { min: number; max: number };
    tenure: { min: number; max: number };
    eselon: string[];
    education: string[];
    region: string[];
    unit: string[];
    rumpun: string[];
    zona?: string[];
    unit_region?: string[];
  };
}

export interface PbnDashboardPeopleResponse {
  dataset_id: string;
  sheet_name: string;
  people: Array<{
    index: number;
    Nama: string | null;
    Eselon: string | null;
    Jabatan: string | null;
    'Pendidikan Terakhir (Th.)': string | null;
    Jurusan: string | null;
    'Universitas/Sekolah Tinggi': string | null;
    NIP?: string | null;
    'Eselon ID'?: string | null;
    Gol?: string | null;
    Pangkat?: string | null;
    'Unit Eselon II'?: string | null;
    'Unit Eselon III'?: string | null;
    'Unit Eselon IV'?: string | null;
    'Tanggal Lahir'?: string | null;
    Usia?: string | null;
    Agama?: string | null;
    Sex?: string | null;
    'Region Homebase'?: string | null;
    Homebase?: string | null;
    'Rumpun Pendidikan'?: string | null;
  }>;
}

export interface PbnDashboardRetirementPerson {
  nip: string | null;
  nama_gelar: string | null;
  unit_eselon_ii: string | null;
  jabatan: string | null;
  eselon: string | null;
  age: string;
  tanggal_pensiun: string;
}

export interface PbnDashboardRetirementPeopleResponse {
  dataset_id: string;
  sheet_name: string;
  people: PbnDashboardRetirementPerson[];
}

export interface PbnDashboardRotationPerson {
  nip: string | null;
  nama_gelar: string | null;
  unit_eselon_ii: string | null;
  jabatan: string | null;
  eselon: string | null;
  tmt_jabatan: string | null;
  masa_jabatan: string;
}

export interface PbnDashboardRotationPeopleResponse {
  dataset_id: string;
  sheet_name: string;
  threshold_years: number;
  people: PbnDashboardRotationPerson[];
}

export interface UnitStandardItem {
  id: number;
  unit_name: string;
  kode_unit: string | null;
  nomenklatur: string | null;
  unit_type: string | null;
  kelas: string | null;
  provinsi: string | null;
  region: string | null;
  latitude: number | null;
  longitude: number | null;
  total_standard: number | null;
  staff_standard: number | null;
  zona?: UnitZona | null;
  is_active?: boolean;
  updated_by: string | null;
  updated_at: string | null;
}

export interface UnitStandardListResponse {
  units: UnitStandardItem[];
  total_units: number;
  configured_units: number;
}

export interface UnitStandardImportResponse {
  updated_count: number;
  created_count: number;
  skipped_rows: number;
  units: UnitStandardItem[];
}

export interface PbnAbkUnitItem {
  id: number;
  unit_name: string;
  kode_unit: string | null;
  unit_type: string | null;
  kelas: string | null;
  provinsi: string | null;
  region: string | null;
  latitude: number | null;
  longitude: number | null;
  total_bezetting: number;
  total_standard: number | null;
  total_fulfillment_pct: number | null;
  staff_bezetting: number;
  staff_standard: number | null;
  staff_fulfillment_pct: number | null;
  retiring_1y_total: number;
  retiring_1y_staff: number;
  zona?: UnitZona | null;
  is_active?: boolean;
}

export interface PbnAbkMapSummary {
  total_units: number;
  mapped_units: number;
  configured_total_units: number;
  configured_staff_units: number;
  overall_total_bezetting: number;
  overall_total_standard: number;
  overall_total_fulfillment_pct: number | null;
  overall_staff_bezetting: number;
  overall_staff_standard: number;
  overall_staff_fulfillment_pct: number | null;
}

export interface PbnAbkMapResponse {
  dataset_id: string;
  sheet_name: string;
  summary: PbnAbkMapSummary;
  units: PbnAbkUnitItem[];
}

export interface AbkMutationSimulationSummary {
  id: number;
  name: string;
  description: string | null;
  item_count: number;
  is_finalized: boolean;
  has_pending_changes: boolean;
  finalized_by: string | null;
  finalized_at: string | null;
  created_by: string;
  updated_by: string;
  created_at: string;
  updated_at: string;
}

export interface AbkMutationSimulationListResponse {
  simulations: AbkMutationSimulationSummary[];
}

export interface AbkMutationSimulationItem {
  id: number;
  simulation_id: number;
  nip: string;
  employee_name: string;
  source_unit_name: string | null;
  target_unit_id: number | null;
  target_unit_name: string;
  eselon_label: string | null;
  is_staff: boolean;
  is_retiring_1y: boolean;
  found_in_source: boolean;
  is_same_unit: boolean;
  notes: string | null;
  created_by: string;
  created_at: string;
}

export interface AbkMutationImpactedUnit {
  unit_id: number | null;
  unit_name: string;
  kode_unit: string | null;
  unit_type: string | null;
  kelas: string | null;
  provinsi: string | null;
  region: string | null;
  is_active: boolean;
  total_standard: number | null;
  staff_standard: number | null;
  before_total_bezetting: number;
  after_total_bezetting: number;
  before_staff_bezetting: number;
  after_staff_bezetting: number;
  before_retiring_1y_total: number;
  after_retiring_1y_total: number;
  before_retiring_1y_staff: number;
  after_retiring_1y_staff: number;
  incoming_total: number;
  outgoing_total: number;
  incoming_staff: number;
  outgoing_staff: number;
}

export interface AbkMutationSimulationDetailResponse {
  id: number;
  name: string;
  description: string | null;
  is_finalized: boolean;
  has_pending_changes: boolean;
  finalized_by: string | null;
  finalized_at: string | null;
  created_by: string;
  updated_by: string;
  created_at: string;
  updated_at: string;
  items: AbkMutationSimulationItem[];
  impacted_units: AbkMutationImpactedUnit[];
  effective_moves_count: number;
  unresolved_count: number;
}

export interface AbkMutationEmployeeLookupItem {
  nip: string;
  name: string;
  unit_name: string;
  eselon_label: string | null;
  is_staff: boolean;
  is_retiring_1y: boolean;
}

export interface AbkMutationEmployeeLookupResponse {
  employees: AbkMutationEmployeeLookupItem[];
}

export interface AbkMutationImportRowError {
  row_number: number;
  nip: string | null;
  target_unit: string | null;
  reason: string;
}

export interface AbkMutationImportResponse {
  mode: 'append' | 'replace';
  total_rows: number;
  added_count: number;
  updated_count: number;
  skipped_count: number;
  errors: AbkMutationImportRowError[];
  simulation: AbkMutationSimulationDetailResponse;
}

export type PbnDownloadColumnGroup = 'source' | 'location' | 'ref_keys';
export type PbnDownloadFormat = 'xlsx' | 'csv';

export interface PbnDownloadColumnOption {
  key: string;
  label: string;
  group: PbnDownloadColumnGroup;
  source_table: string;
  default_selected: boolean;
}

export interface PbnDownloadColumnsResponse {
  dataset_id: string;
  sheet_name: string;
  total_rows: number;
  unfiltered_rows: number;
  columns: PbnDownloadColumnOption[];
}

export interface PbnDownloadRequest {
  filters: PbnDashboardFilters;
  columns: string[];
  format: PbnDownloadFormat;
  ignore_filters?: boolean;
}

export interface RemoveDuplicatesResponse {
  dataset_id: string;
  original_rows: number;
  removed_rows: number;
  remaining_rows: number;
  preview: DatasetPreview;
}

// ─── API Payloads ───────────────────────────────────────────────────────────

export interface RemoveColumnsPayload {
  dataset_id: string;
  columns_to_keep: string[];
  sheet_name?: string;
}

export interface RenameColumnsPayload {
  dataset_id: string;
  rename_map: Record<string, string>;
  sheet_name?: string;
}

export interface RemoveDuplicatesPayload {
  dataset_id: string;
  columns: string[];
  sheet_name?: string;
}

export interface DeleteRowsPayload {
  dataset_id: string;
  mode: 'first' | 'last' | 'custom';
  count?: number;
  row?: number;
  sheet_name?: string;
}

export interface UseFirstRowAsHeaderPayload {
  dataset_id: string;
  sheet_name?: string;
}

export interface AutoCleanPayload {
  dataset_id: string;
  mode: string;
  sheet_name?: string;
}

// ─── UI State ───────────────────────────────────────────────────────────────

export type AppStatus =
  | 'idle'
  | 'uploading'
  | 'ready'
  | 'cleaning'
  | 'error';

export interface ColumnRenameEntry {
  original: string;
  current: string;
  renamed: string;
}

export type PelantikanStatus = 'draft' | 'ready' | 'generated';
export type PelantikanLookupStatus = 'matched' | 'not_found' | 'missing_nip' | 'duplicate';
export type PelantikanModality = 'daring' | 'luring';
export type PelantikanWorkflowMode = 'single_sheet' | 'all_sheets';
export type PelantikanImportStrategy =
  | 'single_sheet'
  | 'all_sheets'
  | 'selected_sheets'
  | 'isolated_sheets';

export interface PelantikanAgendaFields {
  tanggal_pelantikan: string;
  nd_undangan_pelantikan: string;
  tanggal_nd_undangan_pelantikan: string;
  jam_pelantikan: string;
  dresscode: string;
  level_jabatan: string;
}

export interface PelantikanAgenda extends PelantikanAgendaFields {
  id: string;
  hari_pelantikan: string;
  status: PelantikanStatus;
  workflow_mode: PelantikanWorkflowMode;
  import_strategy: PelantikanImportStrategy;
  uploaded_filename: string | null;
  uploaded_sheet: string | null;
  last_generated_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PelantikanAgendaPerson {
  id: number;
  row_number: number;
  source_no: string | null;
  source_sheet: string | null;
  source_row_number: number | null;
  source_nama_nip: string | null;
  source_jabatan_saat_ini: string | null;
  source_usul_jabatan_baru: string | null;
  nip: string | null;
  nama: string;
  jabatan: string;
  unit_eselon_ii: string;
  unit_kerja_id: number | null;
  unit_city: string;
  eselon: string | null;
  lookup_status: PelantikanLookupStatus;
  selected: boolean;
  modality: PelantikanModality | null;
}

export interface PelantikanAgendaDetail extends PelantikanAgenda {
  people: PelantikanAgendaPerson[];
}

export interface PelantikanAgendaSummary extends PelantikanAgenda {
  people_count: number;
  selected_count: number;
}

export interface PelantikanAgendaUploadResult {
  selected_sheet: string;
  row_count: number;
  people: PelantikanAgendaPerson[];
  processed_sheets: string[];
  skipped_sheets: string[];
  duplicate_count: number;
}

export interface PelantikanPersonChoice {
  id: number;
  selected: boolean;
  modality: PelantikanModality | null;
}
