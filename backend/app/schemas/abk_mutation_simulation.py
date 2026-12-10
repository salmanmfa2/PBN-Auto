from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class AbkMutationSimulationCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=160)
    description: str | None = Field(default=None, max_length=2000)


class AbkMutationSimulationUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=160)
    description: str | None = Field(default=None, max_length=2000)


class AbkMutationSimulationSummary(BaseModel):
    id: int
    name: str
    description: str | None = None
    item_count: int = 0
    is_finalized: bool = False
    has_pending_changes: bool = True
    finalized_by: str | None = None
    finalized_at: datetime | None = None
    created_by: str
    updated_by: str
    created_at: datetime
    updated_at: datetime


class AbkMutationSimulationListResponse(BaseModel):
    simulations: list[AbkMutationSimulationSummary]


class AbkMutationSimulationItemCreate(BaseModel):
    nip: str = Field(..., min_length=1, max_length=32)
    target_unit_id: int | None = None
    target_unit_name: str | None = Field(default=None, max_length=255)
    notes: str | None = Field(default=None, max_length=255)


class AbkMutationSimulationBulkItemsCreate(BaseModel):
    items: list[AbkMutationSimulationItemCreate] = Field(..., min_length=1, max_length=200)


class AbkMutationSimulationItemResponse(BaseModel):
    id: int
    simulation_id: int
    nip: str
    employee_name: str
    source_unit_name: str | None = None
    target_unit_id: int | None = None
    target_unit_name: str
    eselon_label: str | None = None
    is_staff: bool = False
    is_retiring_1y: bool = False
    found_in_source: bool = True
    is_same_unit: bool = False
    notes: str | None = None
    created_by: str
    created_at: datetime


class AbkMutationImpactedUnit(BaseModel):
    unit_id: int | None = None
    unit_name: str
    kode_unit: str | None = None
    unit_type: str | None = None
    kelas: str | None = None
    provinsi: str | None = None
    region: str | None = None
    is_active: bool = True
    total_standard: int | None = None
    staff_standard: int | None = None
    before_total_bezetting: int
    after_total_bezetting: int
    before_staff_bezetting: int
    after_staff_bezetting: int
    before_retiring_1y_total: int
    after_retiring_1y_total: int
    before_retiring_1y_staff: int
    after_retiring_1y_staff: int
    incoming_total: int
    outgoing_total: int
    incoming_staff: int
    outgoing_staff: int


class AbkMutationSimulationDetailResponse(BaseModel):
    id: int
    name: str
    description: str | None = None
    is_finalized: bool = False
    has_pending_changes: bool = True
    finalized_by: str | None = None
    finalized_at: datetime | None = None
    created_by: str
    updated_by: str
    created_at: datetime
    updated_at: datetime
    items: list[AbkMutationSimulationItemResponse]
    impacted_units: list[AbkMutationImpactedUnit]
    effective_moves_count: int = 0
    unresolved_count: int = 0


class AbkMutationEmployeeLookupItem(BaseModel):
    nip: str
    name: str
    unit_name: str
    eselon_label: str | None = None
    is_staff: bool = False
    is_retiring_1y: bool = False


class AbkMutationEmployeeLookupResponse(BaseModel):
    employees: list[AbkMutationEmployeeLookupItem]


class AbkMutationImportRowError(BaseModel):
    row_number: int
    nip: str | None = None
    target_unit: str | None = None
    reason: str


class AbkMutationImportResponse(BaseModel):
    mode: Literal["append", "replace"]
    total_rows: int
    added_count: int
    updated_count: int
    skipped_count: int
    errors: list[AbkMutationImportRowError]
    simulation: AbkMutationSimulationDetailResponse
