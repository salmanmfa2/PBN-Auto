from datetime import datetime
from decimal import Decimal
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field


PerformanceEmployeeSource = str
PerformanceFormula = Literal["70:30", "90:10", "50:50"]
PerformanceRecordSourceMode = Literal["reference", "manual"]


class PerformanceDatasetStatus(BaseModel):
    period: str
    row_count: int
    revision: int = 1
    employee_source: PerformanceEmployeeSource = "fetch_pbnopen"
    uploaded_at: datetime
    uploaded_by_user: str
    uploaded_by_name: str


class PerformancePeriodOption(BaseModel):
    period: str
    row_count: int


class PerformanceUploadValidation(BaseModel):
    period: str
    row_count: int
    unidentified_count: int = 0
    normalized_penalty_count: int = 0


class PerformanceCorrectionSourceYear(BaseModel):
    year: int
    available_tw: list[int]


class PerformanceCorrectionSourceRow(BaseModel):
    form_id: str
    id_unit: str
    submitted_at: str | None


class PerformanceCorrectionConflictCandidate(BaseModel):
    value: str
    sources: list[PerformanceCorrectionSourceRow]


class PerformanceCorrectionConflict(BaseModel):
    nip: str
    employee_name: str | None = None
    existing_value: float | None = None
    candidates: list[PerformanceCorrectionConflictCandidate]


class PerformanceCorrectionPreviewChange(BaseModel):
    nip: str
    employee_name: str
    existing_value: float | None
    pride_value: float | None
    is_conflict: bool = False


class PerformanceCorrectionSyncRequest(BaseModel):
    conflict_resolutions: dict[str, str] = Field(default_factory=dict)
    conflict_action: Literal["accept_all", "ignore_all"] | None = None


class PerformanceCorrectionSyncPreview(BaseModel):
    period: str
    source_year: int
    source_tw: int
    row_count: int
    source_row_count: int
    source_nip_count: int
    matched_count: int
    unmatched_count: int
    duplicate_nip_group_count: int
    ignored_unit_row_count: int
    source_only_nip_count: int
    conflicts: list[PerformanceCorrectionConflict]
    changed_rows: list[PerformanceCorrectionPreviewChange] = Field(default_factory=list)


class PerformanceCorrectionSyncResult(PerformanceCorrectionSyncPreview):
    resolved_conflict_count: int


class PerformanceHistogramBin(BaseModel):
    start: int
    end: int
    label: str
    count: int


class PerformanceCorrectionStats(BaseModel):
    count: int
    positive_count: int
    negative_count: int
    average: float | None
    minimum: float | None
    maximum: float | None


class PerformanceMetricComparison(BaseModel):
    current: float | None
    previous: float | None
    delta: float | None
    percentage_change: float | None


class PerformanceAnalysisGroup(BaseModel):
    label: str
    employee_count: int
    npk_maksimal_count: int = 0
    npk_maksimal_percentage: float = 0.0
    hukdis_count: int
    dampak_pelanggaran_count: int
    dampak_perilaku_count: int
    correction: PerformanceCorrectionStats
    histogram: list[PerformanceHistogramBin]
    status_counts: dict[str, int]


class PerformanceAnalysisResponse(BaseModel):
    dataset: PerformanceDatasetStatus | None
    group_by: str
    total_employees: int
    groups: list[PerformanceAnalysisGroup]


class PerformanceUnitMetrics(BaseModel):
    label: str
    unit_kerja_id: int | None
    nkp_awal_status_counts: dict[str, int]
    nkp_perhitungan_status_counts: dict[str, int]
    nkp_akhir_status_counts: dict[str, int]
    employee_count: int
    average_npk: float | None
    npk_maksimal_count: int
    npk_maksimal_percentage: float
    average_nhk: float | None
    average_nkp_awal: float | None
    average_nko: float | None
    average_nkp_perhitungan: float | None
    nkp_perhitungan_sangat_istimewa_count: int
    nkp_perhitungan_sangat_istimewa_percentage: float
    hukdis_count: int
    dampak_pelanggaran_count: int
    dampak_perilaku_count: int
    correction: PerformanceCorrectionStats
    correction_percentage: float
    average_nkp_akhir: float | None
    nkp_akhir_sangat_istimewa_count: int
    nkp_akhir_sangat_istimewa_percentage: float
    status_gap_count: int
    comparison: dict[str, PerformanceMetricComparison]


class PerformanceUnitEselonIVSummary(PerformanceUnitMetrics):
    pass


class PerformanceUnitEselonIIISummary(PerformanceUnitMetrics):
    children: list[PerformanceUnitEselonIVSummary]


class PerformanceUnitSummary(PerformanceUnitMetrics):
    children: list[PerformanceUnitEselonIIISummary]


class PerformanceOverviewUnitSangatIstimewa(BaseModel):
    label: str
    employee_count: int
    sangat_istimewa_count: int
    sangat_istimewa_percentage: float
    nkp_perhitungan_sangat_istimewa_count: int = 0
    nkp_perhitungan_sangat_istimewa_percentage: float = 0.0
    previous_employee_count: int | None = None
    previous_sangat_istimewa_count: int | None = None
    previous_sangat_istimewa_percentage: float | None = None


class PerformanceOverviewUnitNpkMaksimal(BaseModel):
    label: str
    employee_count: int
    npk_maksimal_count: int
    npk_maksimal_percentage: float


class PerformanceDashboardResponse(BaseModel):
    dataset: PerformanceDatasetStatus | None
    previous_period: str | None
    available_periods: list[PerformancePeriodOption]
    total_employees: int
    unit_eselon_ii_options: list[str]
    unit_eselon_iii_options: list[str]
    unit_eselon_iv_options: list[str]
    eselon_options: list[str]
    unit_eselon_options: list[str]
    overview: PerformanceAnalysisGroup
    overview_previous: PerformanceAnalysisGroup | None
    overview_comparison: dict[str, PerformanceMetricComparison]
    overview_unit_sangat_istimewa: list[PerformanceOverviewUnitSangatIstimewa] = Field(
        default_factory=list
    )
    overview_unit_npk_maksimal: list[PerformanceOverviewUnitNpkMaksimal] = Field(
        default_factory=list
    )
    units: list[PerformanceUnitSummary]


class PerformanceUnitComparisonRead(BaseModel):
    label: str
    period: str | None
    previous_period: str | None
    comparison: dict[str, PerformanceMetricComparison]


class PerformanceInsightRead(BaseModel):
    content: str
    updated_at: datetime | None
    updated_by_name: str | None


class PerformanceInsightUpdate(BaseModel):
    content: str = Field(max_length=10000)


class PerformanceRecordRead(BaseModel):
    nama: str
    nip: str
    unit_eselon_ii: str
    unit_eselon_iii: str
    unit_eselon_iv: str
    eselon: str
    unit_kerja_id: int | None = None
    nhk: float | None
    npk: float | None
    nhk_kalibrasi: float | None
    npk_kalibrasi: float | None
    nkp_awal: float | None
    rating_hasil_kerja_awal: str | None
    rating_perilaku_kerja_awal: str | None
    predikat_kinerja_awal: str | None
    nilai_hukuman_disiplin: float | None
    nilai_dampak_pelanggaran_disiplin: float | None
    nilai_dampak_perilaku: float | None
    nilai_koreksi: float | None
    nko: float | None
    nkp_perhitungan: float | None
    status_nkp_perhitungan: str
    formula_used: PerformanceFormula
    nkp_akhir: float | None
    rating_hasil_kerja: str | None
    rating_perilaku_kerja: str | None
    predikat_kinerja: str | None
    status: str


class PerformanceRecordMutationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    period: str = Field(min_length=7, max_length=7)
    source_mode: PerformanceRecordSourceMode = "manual"
    nip: str = Field(min_length=16, max_length=18)
    nama: str = Field(default="", max_length=512)
    unit_eselon_ii: str = Field(default="Unidentified", max_length=255)
    unit_eselon_iii: str = Field(default="Unidentified", max_length=255)
    unit_eselon_iv: str = Field(default="Unidentified", max_length=255)
    eselon: str = Field(default="Unidentified", max_length=255)
    unit_kerja_id: int | None = None
    nhk: Decimal | None = None
    npk: Decimal | None = None
    nhk_kalibrasi: Decimal | None = None
    npk_kalibrasi: Decimal | None = None
    nkp_awal: Decimal | None = None
    rating_hasil_kerja_awal: str | None = Field(default=None, max_length=300)
    rating_perilaku_kerja_awal: str | None = Field(default=None, max_length=300)
    predikat_kinerja_awal: str | None = Field(default=None, max_length=300)
    nilai_hukuman_disiplin: Decimal | None = None
    nilai_dampak_pelanggaran_disiplin: Decimal | None = None
    nilai_dampak_perilaku: Decimal | None = None
    nilai_koreksi: Decimal | None = None
    nko: Decimal | None = None
    formula_used: PerformanceFormula
    rating_hasil_kerja: str | None = Field(default=None, max_length=300)
    rating_perilaku_kerja: str | None = Field(default=None, max_length=300)
    predikat_kinerja: str | None = Field(default=None, max_length=300)


class PerformanceReferenceEmployeeRead(BaseModel):
    period: str
    employee_source: PerformanceEmployeeSource
    nip: str
    nama: str
    unit_eselon_ii: str
    unit_eselon_iii: str
    unit_eselon_iv: str
    eselon: str
    unit_kerja_id: int | None


class PerformanceRecordMutationResponse(BaseModel):
    period: str
    record: PerformanceRecordRead
    changed: bool = True


class PerformanceKinerjaRecordAuditRead(BaseModel):
    id: int
    period: str
    nip: str
    old_nip: str | None
    action: Literal["created", "updated", "formula_reset", "resync_calculated"]
    changes: dict[str, dict[str, Any]]
    changed_by_user: str
    changed_by_name: str
    changed_at: datetime


class PerformanceKinerjaRecordAuditPage(BaseModel):
    records: list[PerformanceKinerjaRecordAuditRead]


class PerformanceFormulaRestoreResult(BaseModel):
    period: str
    record_count: int
    changed_count: int


class PerformanceRecordsResponse(BaseModel):
    period: str | None
    page: int
    page_size: int
    total: int
    records: list[PerformanceRecordRead]
    filter_options: dict[str, list[str]] = Field(default_factory=dict)
    numeric_ranges: dict[str, tuple[float | None, float | None]] = Field(default_factory=dict)


class PerformanceCorrectionEditRequest(BaseModel):
    period: str = Field(min_length=7, max_length=7)
    nip: str = Field(min_length=16, max_length=18)
    nilai_koreksi: Decimal


class PerformanceCorrectionEditResult(BaseModel):
    period: str
    nip: str
    nilai_koreksi: float | None
    nkp_akhir: float | None
    status: str
    changed: bool
    nkp_perhitungan: float | None = None
    status_nkp_perhitungan: str | None = None


class PerformanceCorrectionBatchResult(BaseModel):
    period: str
    input_count: int
    updated_count: int
    unchanged_count: int


class PerformanceCorrectionEditLogRead(BaseModel):
    id: int
    period: str
    nip: str
    employee_name: str
    old_value: float | None
    new_value: float
    edited_by_user: str
    edited_by_name: str
    edited_at: datetime


class PerformanceCorrectionEditLogPage(BaseModel):
    page: int
    page_size: int
    total: int
    records: list[PerformanceCorrectionEditLogRead]


class PerformanceReportKpiSummary(BaseModel):
    employee_count: int
    average_npk: float | None = None
    average_nkp_awal: float | None = None
    average_nkp_perhitungan: float | None = None
    average_nkp_akhir: float | None = None
    comparison: dict[str, PerformanceMetricComparison] = Field(default_factory=dict)


class PerformanceReportStatusRow(BaseModel):
    status: str
    previous_count: int | None = None
    previous_percentage: float | None = None
    before_correction_count: int
    before_correction_percentage: float
    current_count: int
    current_percentage: float
    delta_vs_previous_pp: float | None = None


class PerformanceReportTopCorrectedUnit(BaseModel):
    label: str
    employee_count: int
    correction_count: int
    correction_percentage: float


class PerformanceReportCorrectionSummary(BaseModel):
    count: int
    percentage: float
    positive_count: int
    negative_count: int
    upgraded_to_sangat_istimewa_count: int
    downgraded_from_sangat_istimewa_count: int
    top_corrected_units: list[PerformanceReportTopCorrectedUnit] = Field(
        default_factory=list
    )


class PerformanceReportGovernanceSummary(BaseModel):
    hukdis_count: int
    hukdis_delta: int | None = None
    dampak_pelanggaran_count: int
    dampak_pelanggaran_delta: int | None = None
    dampak_perilaku_count: int
    dampak_perilaku_delta: int | None = None


class PerformanceReportEselonItem(BaseModel):
    eselon: str
    employee_count: int
    average_nkp_akhir: float | None = None
    sangat_istimewa_count: int
    sangat_istimewa_percentage: float


class PerformanceReportSummaryResponse(BaseModel):
    period: str
    quarter: str
    year: str
    previous_period: str | None = None
    unit_eselon_ii_filter: list[str] = Field(default_factory=list)
    eselon_filter: list[str] = Field(default_factory=list)
    unit_label: str
    eselon_label: str
    has_custom_units: bool
    kpi: PerformanceReportKpiSummary
    status_rows: list[PerformanceReportStatusRow] = Field(default_factory=list)
    correction: PerformanceReportCorrectionSummary
    governance: PerformanceReportGovernanceSummary
    npk_maksimal_top5: list[PerformanceOverviewUnitNpkMaksimal] = Field(
        default_factory=list
    )
    npk_maksimal_lowest5: list[PerformanceOverviewUnitNpkMaksimal] = Field(
        default_factory=list
    )
    unit_sangat_istimewa: list[PerformanceOverviewUnitSangatIstimewa] = Field(
        default_factory=list
    )
    eselon_summary: list[PerformanceReportEselonItem] = Field(default_factory=list)
    generated_by: str
    generated_at: str
