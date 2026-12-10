from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field


UnitZona = Literal["Perintis", "Berkembang", "Mapan", "Strategis"]


class UnitStandardItem(BaseModel):
    id: int
    unit_name: str
    kode_unit: str | None = None
    nomenklatur: str | None = None
    unit_type: str | None = None
    kelas: str | None = None
    provinsi: str | None = None
    region: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    total_standard: int | None = None
    staff_standard: int | None = None
    zona: UnitZona | None = None
    is_active: bool = True
    updated_by: str | None = None
    updated_at: datetime | None = None


class UnitStandardListResponse(BaseModel):
    units: list[UnitStandardItem]
    total_units: int
    configured_units: int


class UnitStandardUpdateItem(BaseModel):
    id: int
    total_standard: int | None = Field(default=None, ge=0)
    staff_standard: int | None = Field(default=None, ge=0)
    zona: UnitZona | None = None


class UnitStandardBulkUpdateRequest(BaseModel):
    items: list[UnitStandardUpdateItem]


class UnitStandardActiveUpdate(BaseModel):
    is_active: bool


class UnitStandardImportResponse(BaseModel):
    updated_count: int
    created_count: int
    skipped_rows: int
    units: list[UnitStandardItem]
