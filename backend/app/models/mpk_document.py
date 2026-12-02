from datetime import date, datetime, timezone

from sqlalchemy import Boolean, CheckConstraint, Date, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.history_db import Base


class MpkDocument(Base):
    __tablename__ = "mpk_documents"
    __table_args__ = (
        CheckConstraint(
            "cluster IN ('Mutasi', 'Kinerja', 'Grading', 'Research', 'IT', 'Other')",
            name="chk_mpk_documents_cluster",
        ),
        CheckConstraint(
            "version_number >= 1",
            name="chk_mpk_documents_version_number",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    base_document_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("mpk_documents.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    cluster: Mapped[str] = mapped_column(String(32), nullable=False)
    custom_cluster: Mapped[str | None] = mapped_column(String(255), nullable=True)
    document_url: Mapped[str] = mapped_column(Text, nullable=False)
    document_password_hash: Mapped[str | None] = mapped_column(Text, nullable=True)
    high_security_encryption: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
    )
    last_updated: Mapped[date] = mapped_column(Date, nullable=False)
    version_number: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    is_archived: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
    )
    created_by_user: Mapped[str] = mapped_column(String(80), nullable=False)
    created_by_name: Mapped[str] = mapped_column(String(200), nullable=False)
    updated_by_user: Mapped[str | None] = mapped_column(String(80), nullable=True)
    updated_by_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )
