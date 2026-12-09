from datetime import datetime

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.mysql import LONGTEXT
from sqlalchemy.orm import Mapped, mapped_column

from app.history_db import Base


_LongText = Text().with_variant(LONGTEXT(), "mysql").with_variant(LONGTEXT(), "mariadb")


class TemplateVersion(Base):
    __tablename__ = "template_versions"
    __table_args__ = (
        UniqueConstraint(
            "slot_key",
            "version_number",
            name="uq_template_versions_slot_version",
        ),
        UniqueConstraint(
            "active_slot_key",
            name="uq_template_versions_active_slot",
        ),
        CheckConstraint(
            "validation_status IN ('valid', 'warning', 'invalid')",
            name="chk_template_versions_validation_status",
        ),
        Index(
            "ix_template_versions_slot_active",
            "slot_key",
            "is_active",
            "is_deleted",
        ),
        Index(
            "ix_template_versions_sha256",
            "slot_key",
            "sha256",
        ),
        Index(
            "ix_template_versions_created_at",
            "created_at",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    slot_key: Mapped[str] = mapped_column(String(64), nullable=False)
    version_number: Mapped[int] = mapped_column(Integer, nullable=False)
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    stored_path: Mapped[str] = mapped_column(String(1024), nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(BigInteger, nullable=False, default=0)
    sha256: Mapped[str] = mapped_column(String(64), nullable=False)
    detected_placeholders_json: Mapped[str] = mapped_column(
        _LongText,
        nullable=False,
        default="[]",
    )
    validation_report_json: Mapped[str | None] = mapped_column(
        _LongText,
        nullable=True,
    )
    validation_status: Mapped[str] = mapped_column(
        String(24),
        nullable=False,
        default="valid",
    )
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    active_slot_key: Mapped[str | None] = mapped_column(String(64), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    uploaded_by: Mapped[str | None] = mapped_column(
        String(80),
        ForeignKey(
            "users.user",
            ondelete="SET NULL",
            name="fk_template_versions_uploaded_by",
        ),
        nullable=True,
    )
    activated_by: Mapped[str | None] = mapped_column(
        String(80),
        ForeignKey(
            "users.user",
            ondelete="SET NULL",
            name="fk_template_versions_activated_by",
        ),
        nullable=True,
    )
    activated_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
        server_default=func.current_timestamp(),
    )


class TemplateVersionAuditLog(Base):
    __tablename__ = "template_version_audit_logs"
    __table_args__ = (
        Index(
            "ix_template_audit_slot_created",
            "slot_key",
            "created_at",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    slot_key: Mapped[str] = mapped_column(String(64), nullable=False)
    version_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey(
            "template_versions.id",
            ondelete="SET NULL",
            name="fk_template_audit_version",
        ),
        nullable=True,
    )
    action: Mapped[str] = mapped_column(String(32), nullable=False)
    actor_user: Mapped[str | None] = mapped_column(
        String(80),
        ForeignKey(
            "users.user",
            ondelete="SET NULL",
            name="fk_template_audit_actor",
        ),
        nullable=True,
    )
    detail: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
        server_default=func.current_timestamp(),
    )
