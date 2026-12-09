from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


TemplateFormat = Literal["docx", "pptx"]
TemplateValidationStatus = Literal["valid", "warning", "invalid"]
TemplateActiveSource = Literal["custom", "bundled_default"]
TemplateSlotKey = Literal[
    "sitasi_es3_standard",
    "sitasi_es3_three_row",
    "sitasi_es4",
    "baperjakat_combined",
    "candidate_profile_single",
    "candidate_profile_batch",
    "pelantikan_nd_daring",
    "pelantikan_nd_luring",
    "pelantikan_lampiran_pengantar",
]
PlaceholderKind = Literal["required", "optional", "preserved_system", "unknown"]
TemplateAuditAction = Literal["upload", "activate", "reset_default", "delete"]
TemplatePreviewMode = Literal["download", "summary"]


class TemplateVersionUploadInput(BaseModel):
    notes: str | None = Field(default=None, max_length=2000)
    activate: bool = False
    confirm_warnings: bool = False

    @field_validator("notes")
    @classmethod
    def normalize_optional_notes(cls, value: str | None) -> str | None:
        if value is None:
            return None
        normalized = value.strip()
        return normalized or None


class TemplateVersionActivateRequest(BaseModel):
    confirm_warnings: bool = False


class TemplateSlotResetRequest(BaseModel):
    reason: str | None = Field(default=None, max_length=1000)

    @field_validator("reason")
    @classmethod
    def normalize_optional_reason(cls, value: str | None) -> str | None:
        if value is None:
            return None
        normalized = value.strip()
        return normalized or None


class DetectedPlaceholderItem(BaseModel):
    token: str
    kind: PlaceholderKind
    locations: list[str] = Field(default_factory=list)
    count: int = Field(ge=0)


class TemplateStructuralCheck(BaseModel):
    code: str
    passed: bool
    message: str


class TemplateSlotContract(BaseModel):
    required_placeholders: list[str] = Field(default_factory=list)
    optional_placeholders: list[str] = Field(default_factory=list)
    preserved_system_tokens: list[str] = Field(default_factory=list)
    required_shape_ids: list[int] = Field(default_factory=list)
    table_rules: list[str] = Field(default_factory=list)
    authoring_notes: str | None = None


class TemplateVersionSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slot_key: TemplateSlotKey
    version_number: int
    original_filename: str
    file_size_bytes: int
    sha256: str
    validation_status: TemplateValidationStatus
    is_active: bool
    notes: str | None = None
    uploaded_by: str | None = None
    activated_by: str | None = None
    activated_at: datetime | None = None
    created_at: datetime


class TemplateVersionDetail(TemplateVersionSummary):
    detected_placeholders: list[DetectedPlaceholderItem] = Field(default_factory=list)
    structural_checks: list[TemplateStructuralCheck] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)
    errors: list[str] = Field(default_factory=list)


class TemplateSlotSummary(BaseModel):
    slot_key: TemplateSlotKey
    display_name: str
    module: str
    file_format: TemplateFormat
    default_filename: str
    active_source: TemplateActiveSource
    active_version: TemplateVersionSummary | None = None
    version_count: int = 0
    contract: TemplateSlotContract


class TemplateSlotListResponse(BaseModel):
    storage_configured: bool
    slots: list[TemplateSlotSummary] = Field(default_factory=list)


class TemplateAuditLogItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slot_key: TemplateSlotKey
    version_id: int | None = None
    action: TemplateAuditAction
    actor_user: str | None = None
    detail: str | None = None
    created_at: datetime


class TemplateSlotDetailResponse(BaseModel):
    slot: TemplateSlotSummary
    versions: list[TemplateVersionDetail] = Field(default_factory=list)
    audit_logs: list[TemplateAuditLogItem] = Field(default_factory=list)


class TemplateInspectionResponse(BaseModel):
    slot_key: TemplateSlotKey
    original_filename: str
    file_format: TemplateFormat
    file_size_bytes: int
    sha256: str
    validation_status: TemplateValidationStatus
    can_activate: bool
    detected_placeholders: list[DetectedPlaceholderItem] = Field(default_factory=list)
    missing_required_placeholders: list[str] = Field(default_factory=list)
    missing_optional_placeholders: list[str] = Field(default_factory=list)
    missing_required_shape_ids: list[int] = Field(default_factory=list)
    structural_checks: list[TemplateStructuralCheck] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)
    errors: list[str] = Field(default_factory=list)


class TemplateVersionCreateResponse(BaseModel):
    version: TemplateVersionDetail
    inspection: TemplateInspectionResponse
    duplicate_of_version: int | None = None


class TemplateVersionActionResponse(BaseModel):
    slot: TemplateSlotSummary
    version: TemplateVersionDetail


class TemplateVersionDeleteResponse(BaseModel):
    deleted: bool = True
    version_id: int


class TemplatePreviewSnippet(BaseModel):
    index: int
    title: str
    lines: list[str] = Field(default_factory=list)


class TemplatePreviewSummaryResponse(BaseModel):
    slot_key: TemplateSlotKey
    source: str
    validation: TemplateInspectionResponse
    rendered_slide_count: int | None = None
    rendered_table_row_count: int | None = None
    rendered_snippets: list[TemplatePreviewSnippet] = Field(default_factory=list)
    visual_preview_supported: bool = False
