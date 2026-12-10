from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.history_db import Base


class AbkMutationSimulation(Base):
    __tablename__ = "abk_mutation_simulations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_by: Mapped[str] = mapped_column(String(128), nullable=False)
    updated_by: Mapped[str] = mapped_column(String(128), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    finalized_by: Mapped[str | None] = mapped_column(String(128), nullable=True)
    finalized_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    finalized_snapshot_json: Mapped[str | None] = mapped_column(Text, nullable=True)

    items: Mapped[list["AbkMutationSimulationItem"]] = relationship(
        "AbkMutationSimulationItem",
        back_populates="simulation",
        cascade="all, delete-orphan",
        order_by="AbkMutationSimulationItem.id.asc()",
    )


class AbkMutationSimulationItem(Base):
    __tablename__ = "abk_mutation_simulation_items"
    __table_args__ = (
        UniqueConstraint("simulation_id", "nip", name="uq_abk_mut_sim_item_sim_nip"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    simulation_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("abk_mutation_simulations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    nip: Mapped[str] = mapped_column(String(32), nullable=False)
    target_unit_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    target_unit_name: Mapped[str] = mapped_column(String(255), nullable=False)
    notes: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_by: Mapped[str] = mapped_column(String(128), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    simulation: Mapped[AbkMutationSimulation] = relationship(
        "AbkMutationSimulation",
        back_populates="items",
    )
