from datetime import date, datetime
from typing import Literal, Self

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


MpkCluster = Literal["Mutasi", "Kinerja", "Grading", "Research", "IT", "Other"]
MpkStatusFilter = Literal["active", "archived", "all"]

MPK_FIXED_CLUSTERS = ("Mutasi", "Kinerja", "Grading", "Research", "IT", "Other")


class MpkDocumentFields(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=5000)
    cluster: MpkCluster
    custom_cluster: str | None = Field(default=None, max_length=255)
    document_url: str = Field(default="", max_length=4096)
    document_password: str | None = Field(default=None, max_length=4096)
    document_password_confirm: str | None = Field(default=None, max_length=4096)
    high_security_encryption: bool = False
    last_updated: date

    @field_validator("name")
    @classmethod
    def strip_name(cls, value: str) -> str:
        normalized = value.strip()
        if not normalized:
            raise ValueError("Nama Dokumen must not be blank.")
        return normalized

    @field_validator("description", "custom_cluster")
    @classmethod
    def normalize_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        normalized = value.strip()
        return normalized or None

    @field_validator("document_url")
    @classmethod
    def normalize_document_url(cls, value: str) -> str:
        return value.strip()

    @field_validator("document_password")
    @classmethod
    def normalize_document_password(cls, value: str | None) -> str | None:
        if value is None or not value.strip():
            return None
        return value

    @field_validator("document_password_confirm")
    @classmethod
    def normalize_document_password_confirm(cls, value: str | None) -> str | None:
        if value is None or not value.strip():
            return None
        return value

    @model_validator(mode="after")
    def validate_cluster_and_date(self) -> Self:
        if self.cluster == "Other" and not self.custom_cluster:
            raise ValueError("Nama cluster kustom harus diisi ketika Cluster = Other.")
        if self.cluster != "Other":
            self.custom_cluster = None
        if self.last_updated > date.today():
            raise ValueError("Last Updates cannot be a future date.")
        return self


class MpkDocumentCreate(MpkDocumentFields):
    @model_validator(mode="after")
    def validate_high_security_password(self) -> Self:
        if not self.document_url:
            raise ValueError("Link Document must not be blank.")
        if self.high_security_encryption:
            if not self.document_password or not self.document_password_confirm:
                raise ValueError(
                    "Password and Confirm Password are required for High Security Encryption."
                )
            if self.document_password != self.document_password_confirm:
                raise ValueError("Password and Confirm Password must match.")
        else:
            self.document_password = None
            self.document_password_confirm = None
        return self


class MpkDocumentUpdate(MpkDocumentFields):
    current_password: str | None = Field(default=None, max_length=4096)

    @model_validator(mode="after")
    def validate_high_security_password(self) -> Self:
        if not self.high_security_encryption:
            self.document_password = None
            self.document_password_confirm = None
            return self
        if self.document_password or self.document_password_confirm:
            if not self.document_password or not self.document_password_confirm:
                raise ValueError(
                    "Password and Confirm Password are required together."
                )
            if self.document_password != self.document_password_confirm:
                raise ValueError("Password and Confirm Password must match.")
        return self


class MpkDocumentOpenRequest(BaseModel):
    password: str | None = Field(default=None, max_length=4096)


class MpkDocumentOpenResponse(BaseModel):
    document_url: str


class MpkDocumentVersionCreate(BaseModel):
    source_document_id: int = Field(gt=0)
    document_url: str = Field(min_length=1, max_length=4096)
    password: str | None = Field(default=None, max_length=4096)
    last_updated: date

    @field_validator("document_url")
    @classmethod
    def normalize_document_url(cls, value: str) -> str:
        normalized = value.strip()
        if not normalized:
            raise ValueError("Link Document must not be blank.")
        return normalized

    @model_validator(mode="after")
    def validate_date(self) -> Self:
        if self.last_updated > date.today():
            raise ValueError("Last Updates cannot be a future date.")
        return self


class MpkDocumentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    base_document_id: int | None
    root_document_id: int
    name: str
    description: str | None
    cluster: MpkCluster
    custom_cluster: str | None
    cluster_display: str
    document_url: str
    has_document_password: bool
    high_security_encryption: bool
    last_updated: date
    version_number: int
    version_label: str
    status: Literal["Active", "Archived"]
    created_by_user: str
    created_by_name: str
    updated_by_user: str | None
    updated_by_name: str | None
    created_at: datetime
    updated_at: datetime
    duplicate_warning: bool = False


class MpkDocumentList(BaseModel):
    records: list[MpkDocumentRead]
    total: int
    page: int
    page_size: int
    fixed_clusters: list[str]
    custom_clusters: list[str]
