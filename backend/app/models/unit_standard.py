from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Float, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.history_db import Base


class UnitStandard(Base):
    __tablename__ = "ref_abk_unit"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    unit_name: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    kode_unit: Mapped[str | None] = mapped_column(String(32), nullable=True)
    nomenklatur: Mapped[str | None] = mapped_column(String(64), nullable=True)
    unit_type: Mapped[str | None] = mapped_column(String(64), nullable=True)
    kelas: Mapped[str | None] = mapped_column(String(64), nullable=True)
    provinsi: Mapped[str | None] = mapped_column(String(128), nullable=True)
    region: Mapped[str | None] = mapped_column(String(128), nullable=True)
    latitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    total_standard: Mapped[int | None] = mapped_column(Integer, nullable=True)
    staff_standard: Mapped[int | None] = mapped_column(Integer, nullable=True)
    zona: Mapped[str | None] = mapped_column(String(32), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, server_default="1")
    updated_by: Mapped[str | None] = mapped_column(String(128), nullable=True)
    updated_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=True,
    )
