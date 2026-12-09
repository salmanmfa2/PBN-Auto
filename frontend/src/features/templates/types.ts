export type TemplateFormat = 'docx' | 'pptx';

export type TemplateValidationStatus = 'valid' | 'warning' | 'invalid';

export type TemplateActiveSource = 'custom' | 'bundled_default';

export type TemplateSlotKey =
  | 'sitasi_es3_standard'
  | 'sitasi_es3_three_row'
  | 'sitasi_es4'
  | 'baperjakat_combined'
  | 'candidate_profile_single'
  | 'candidate_profile_batch'
  | 'pelantikan_nd_daring'
  | 'pelantikan_nd_luring'
  | 'pelantikan_lampiran_pengantar';

export type PlaceholderKind =
  | 'required'
  | 'optional'
  | 'preserved_system'
  | 'unknown';

export interface DetectedPlaceholderItem {
  token: string;
  kind: PlaceholderKind;
  locations: string[];
  count: number;
}

export interface TemplateStructuralCheck {
  code: string;
  passed: boolean;
  message: string;
}

export interface TemplateSlotContract {
  required_placeholders: string[];
  optional_placeholders: string[];
  preserved_system_tokens: string[];
  required_shape_ids: number[];
  table_rules: string[];
  authoring_notes?: string | null;
}

export interface TemplateVersionSummary {
  id: number;
  slot_key: TemplateSlotKey;
  version_number: number;
  original_filename: string;
  file_size_bytes: number;
  sha256: string;
  validation_status: TemplateValidationStatus;
  is_active: boolean;
  notes: string | null;
  uploaded_by: string | null;
  activated_by: string | null;
  activated_at: string | null;
  created_at: string;
}

export interface TemplateVersionDetail extends TemplateVersionSummary {
  detected_placeholders: DetectedPlaceholderItem[];
  structural_checks: TemplateStructuralCheck[];
  warnings: string[];
  errors: string[];
}

export interface TemplateSlotSummary {
  slot_key: TemplateSlotKey;
  display_name: string;
  module: string;
  file_format: TemplateFormat;
  default_filename: string;
  active_source: TemplateActiveSource;
  active_version: TemplateVersionSummary | null;
  version_count: number;
  contract: TemplateSlotContract;
}

export interface TemplateSlotListResponse {
  storage_configured: boolean;
  slots: TemplateSlotSummary[];
}

export interface TemplateAuditLogItem {
  id: number;
  slot_key: TemplateSlotKey;
  version_id: number | null;
  action: 'upload' | 'activate' | 'reset_default' | 'delete';
  actor_user: string | null;
  detail: string | null;
  created_at: string;
}

export interface TemplateSlotDetailResponse {
  slot: TemplateSlotSummary;
  versions: TemplateVersionDetail[];
  audit_logs: TemplateAuditLogItem[];
}

export interface TemplateInspectionResponse {
  slot_key: TemplateSlotKey;
  original_filename: string;
  file_format: TemplateFormat;
  file_size_bytes: number;
  sha256: string;
  validation_status: TemplateValidationStatus;
  can_activate: boolean;
  detected_placeholders: DetectedPlaceholderItem[];
  missing_required_placeholders: string[];
  missing_optional_placeholders: string[];
  missing_required_shape_ids: number[];
  structural_checks: TemplateStructuralCheck[];
  warnings: string[];
  errors: string[];
}

export interface TemplateVersionCreateResponse {
  version: TemplateVersionDetail;
  inspection: TemplateInspectionResponse;
  duplicate_of_version: number | null;
}

export interface TemplateVersionActionResponse {
  slot: TemplateSlotSummary;
  version: TemplateVersionDetail;
}

export interface TemplatePreviewSnippet {
  index: number;
  title: string;
  lines: string[];
}

export interface TemplatePreviewSummaryResponse {
  slot_key: TemplateSlotKey;
  source: string;
  validation: TemplateInspectionResponse;
  rendered_slide_count: number | null;
  rendered_table_row_count: number | null;
  rendered_snippets: TemplatePreviewSnippet[];
  visual_preview_supported: boolean;
}
