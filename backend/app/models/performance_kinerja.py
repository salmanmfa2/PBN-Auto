from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import DateTime, Index, Integer, Numeric, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.history_db import Base


class PerformanceKinerjaDataset(Base):
    __tablename__ = "performance_kinerja_datasets"
    __table_args__ = (
        UniqueConstraint("period", name="uq_performance_kinerja_dataset_period"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    period: Mapped[str] = mapped_column(String(7), nullable=False)
    row_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    revision: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    employee_source: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        default="fetch_pbnopen",
        server_default="fetch_pbnopen",
    )
    uploaded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
    uploaded_by_user: Mapped[str] = mapped_column(String(80), nullable=False)
    uploaded_by_name: Mapped[str] = mapped_column(String(200), nullable=False)


class PerformanceKinerjaRecord(Base):
    __tablename__ = "performance_kinerja_records"

    dataset_id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
    )
    nip: Mapped[str] = mapped_column(String(18), primary_key=True)
    nama: Mapped[str] = mapped_column(Text, nullable=False)
    unit_eselon_ii: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
        default="Unidentified",
        server_default="Unidentified",
    )
    eselon: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
        default="Unidentified",
        server_default="Unidentified",
    )
    unit_eselon_iii: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
        default="Unidentified",
        server_default="Unidentified",
    )
    unit_eselon_iv: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
        default="Unidentified",
        server_default="Unidentified",
    )
    unit_kerja_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    nhk: Mapped[Decimal | None] = mapped_column(Numeric(18, 8), nullable=True)
    npk: Mapped[Decimal | None] = mapped_column(Numeric(18, 8), nullable=True)
    nhk_kalibrasi: Mapped[Decimal | None] = mapped_column(Numeric(18, 8), nullable=True)
    npk_kalibrasi: Mapped[Decimal | None] = mapped_column(Numeric(18, 8), nullable=True)
    nkp_awal: Mapped[Decimal | None] = mapped_column(Numeric(18, 8), nullable=True)
    rating_hasil_kerja_awal: Mapped[str | None] = mapped_column(Text, nullable=True)
    rating_perilaku_kerja_awal: Mapped[str | None] = mapped_column(Text, nullable=True)
    predikat_kinerja_awal: Mapped[str | None] = mapped_column(Text, nullable=True)
    nilai_hukuman_disiplin: Mapped[Decimal | None] = mapped_column(Numeric(18, 8), nullable=True)
    nilai_dampak_pelanggaran_disiplin: Mapped[Decimal | None] = mapped_column(
        Numeric(18, 8),
        nullable=True,
    )
    nilai_dampak_perilaku: Mapped[Decimal | None] = mapped_column(Numeric(18, 8), nullable=True)
    nilai_koreksi: Mapped[Decimal | None] = mapped_column(Numeric(18, 8), nullable=True)
    nko: Mapped[Decimal | None] = mapped_column(Numeric(18, 8), nullable=True)
    nkp_perhitungan: Mapped[Decimal | None] = mapped_column(Numeric(18, 10), nullable=True)
    status_nkp_perhitungan: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default="Tidak tersedia",
        server_default="Tidak tersedia",
    )
    formula_used: Mapped[str] = mapped_column(
        String(5),
        nullable=False,
        default="90:10",
        server_default="90:10",
    )
    nkp_akhir: Mapped[Decimal | None] = mapped_column(Numeric(18, 8), nullable=True)
    rating_hasil_kerja: Mapped[str | None] = mapped_column(Text, nullable=True)
    rating_perilaku_kerja: Mapped[str | None] = mapped_column(Text, nullable=True)
    predikat_kinerja: Mapped[str | None] = mapped_column(Text, nullable=True)


class PerformanceKinerjaRecordAudit(Base):
    __tablename__ = "performance_kinerja_record_audits"
    __table_args__ = (
        Index(
            "ix_performance_record_audit_period_nip_id",
            "period",
            "nip",
            "id",
        ),
        Index("ix_performance_record_audit_changed_at", "changed_at"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    dataset_id: Mapped[int] = mapped_column(Integer, nullable=False)
    period: Mapped[str] = mapped_column(String(7), nullable=False)
    nip: Mapped[str] = mapped_column(String(18), nullable=False)
    old_nip: Mapped[str | None] = mapped_column(String(18), nullable=True)
    action: Mapped[str] = mapped_column(String(16), nullable=False)
    changes_json: Mapped[str] = mapped_column(Text, nullable=False)
    changed_by_user: Mapped[str] = mapped_column(String(80), nullable=False)
    changed_by_name: Mapped[str] = mapped_column(String(200), nullable=False)
    changed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )


class PerformanceCorrectionEditLog(Base):
    __tablename__ = "performance_correction_edit_logs"
    __table_args__ = (
        Index(
            "ix_performance_correction_edit_period_nip_id",
            "period",
            "nip",
            "id",
        ),
        Index("ix_performance_correction_edit_edited_at", "edited_at"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    period: Mapped[str] = mapped_column(String(7), nullable=False)
    nip: Mapped[str] = mapped_column(String(18), nullable=False)
    employee_name: Mapped[str] = mapped_column(Text, nullable=False)
    old_value: Mapped[Decimal | None] = mapped_column(Numeric(18, 8), nullable=True)
    new_value: Mapped[Decimal] = mapped_column(Numeric(18, 8), nullable=False)
    edited_by_user: Mapped[str] = mapped_column(String(80), nullable=False)
    edited_by_name: Mapped[str] = mapped_column(String(200), nullable=False)
    edited_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )


class PerformanceKinerjaInsight(Base):
    __tablename__ = "performance_kinerja_insights"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    content: Mapped[str] = mapped_column(Text, nullable=False, default="")
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
    updated_by_user: Mapped[str] = mapped_column(String(80), nullable=False)
    updated_by_name: Mapped[str] = mapped_column(String(200), nullable=False)
