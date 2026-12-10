from typing import Literal

from pydantic import BaseModel, Field


class PbnDashboardFilters(BaseModel):
    age_min: int | None = None
    age_max: int | None = None
    tenure_min: int | None = None
    tenure_max: int | None = None
    name: str = ""
    eselon: list[str] = Field(default_factory=list)
    education: list[str] = Field(default_factory=list)
    region: list[str] = Field(default_factory=list)
    unit: list[str] = Field(default_factory=list)
    rumpun: list[str] = Field(default_factory=list)
    zona: list[str] = Field(default_factory=list)
    unit_region: list[str] = Field(default_factory=list)
    

class PbnDashboardCount(BaseModel):
    label: str
    count: int
    percentage: float


class PbnDashboardRange(BaseModel):
    min: int
    max: int


class PbnDashboardAvailableFilters(BaseModel):
    age: PbnDashboardRange
    tenure: PbnDashboardRange
    eselon: list[str]
    education: list[str]
    region: list[str]
    unit: list[str]
    rumpun: list[str]
    zona: list[str] = Field(default_factory=list)
    unit_region: list[str] = Field(default_factory=list)


class PbnRetirementBreakdownItem(BaseModel):
    label: str
    count: int


class PbnRetirementHorizon(BaseModel):
    months: int
    label: str
    total: int
    by_eselon: list[PbnRetirementBreakdownItem]
    top_units: list[PbnRetirementBreakdownItem]


class PbnDashboardResponse(BaseModel):
    dataset_id: str
    sheet_name: str
    total_employees: int
    retirement_count: int = 0
    retirement_forecast: list[PbnRetirementHorizon] = Field(default_factory=list)
    rotation_count: int = 0
    tenure_distribution: list[PbnDashboardCount] = Field(default_factory=list)
    sex_distribution: list[PbnDashboardCount]
    age_group_distribution: list[PbnDashboardCount]
    region_distribution: list[PbnDashboardCount]
    education_level_distribution: list[PbnDashboardCount]
    education_group_distribution: list[PbnDashboardCount]
    unit_distribution: list[PbnDashboardCount]
    religion_distribution: list[PbnDashboardCount]
    available_filters: PbnDashboardAvailableFilters


class PbnDashboardPeopleResponse(BaseModel):
    dataset_id: str
    sheet_name: str
    people: list[dict[str, str | int | None]]


class PbnDashboardRetirementPerson(BaseModel):
    nip: str | None = None
    nama_gelar: str | None = None
    unit_eselon_ii: str | None = None
    jabatan: str | None = None
    eselon: str | None = None
    age: str
    tanggal_pensiun: str


class PbnDashboardRetirementPeopleResponse(BaseModel):
    dataset_id: str
    sheet_name: str
    people: list[PbnDashboardRetirementPerson]


class PbnDashboardRotationPerson(BaseModel):
    nip: str | None = None
    nama_gelar: str | None = None
    unit_eselon_ii: str | None = None
    jabatan: str | None = None
    eselon: str | None = None
    tmt_jabatan: str | None = None
    masa_jabatan: str


class PbnDashboardRotationPeopleResponse(BaseModel):
    dataset_id: str
    sheet_name: str
    threshold_years: int
    people: list[PbnDashboardRotationPerson]


class PbnAbkUnitItem(BaseModel):
    id: int
    unit_name: str
    kode_unit: str | None = None
    unit_type: str | None = None
    kelas: str | None = None
    provinsi: str | None = None
    region: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    total_bezetting: int
    total_standard: int | None = None
    total_fulfillment_pct: float | None = None
    staff_bezetting: int
    staff_standard: int | None = None
    staff_fulfillment_pct: float | None = None
    retiring_1y_total: int
    retiring_1y_staff: int
    zona: Literal["Perintis", "Berkembang", "Mapan", "Strategis"] | None = None
    is_active: bool = True


class PbnAbkMapSummary(BaseModel):
    total_units: int
    mapped_units: int
    configured_total_units: int
    configured_staff_units: int
    overall_total_bezetting: int
    overall_total_standard: int
    overall_total_fulfillment_pct: float | None = None
    overall_staff_bezetting: int
    overall_staff_standard: int
    overall_staff_fulfillment_pct: float | None = None


class PbnAbkMapResponse(BaseModel):
    dataset_id: str
    sheet_name: str
    summary: PbnAbkMapSummary
    units: list[PbnAbkUnitItem]


class PbnDownloadColumnOption(BaseModel):
    key: str
    label: str
    group: Literal["source", "location", "ref_keys"]
    source_table: str
    default_selected: bool = False


class PbnDownloadColumnsResponse(BaseModel):
    dataset_id: str
    sheet_name: str
    total_rows: int
    unfiltered_rows: int
    columns: list[PbnDownloadColumnOption]


class PbnDownloadRequest(BaseModel):
    filters: PbnDashboardFilters = Field(default_factory=PbnDashboardFilters)
    columns: list[str] = Field(min_length=1)
    format: Literal["xlsx", "csv"] = "xlsx"
    ignore_filters: bool = False
