from datetime import date, datetime, timezone

from sqlalchemy import (
    BigInteger,
    Boolean,
    Date,
    DateTime,
    Float,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.history_db import Base


class RefAirport(Base):
    """Reference table of active Indonesian commercial airports."""

    __tablename__ = "ref_airports"

    iata_code: Mapped[str] = mapped_column(String(8), primary_key=True)
    icao_code: Mapped[str | None] = mapped_column(String(8), nullable=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    municipality: Mapped[str | None] = mapped_column(String(128), nullable=True)
    provinsi: Mapped[str | None] = mapped_column(String(128), nullable=True)
    region: Mapped[str | None] = mapped_column(String(64), nullable=True)
    island_group: Mapped[str] = mapped_column(String(64), nullable=False)
    airport_tier: Mapped[str] = mapped_column(
        String(16),
        nullable=False,
        default="medium",
        server_default="medium",
    )
    scheduled_service: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True,
        server_default="1",
    )
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    is_active: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True,
        server_default="1",
    )


class FlightPriceCache(Base):
    """Cached one-way commercial flight prices per airport pair and date."""

    __tablename__ = "flight_price_cache"
    __table_args__ = (
        UniqueConstraint(
            "origin_iata",
            "dest_iata",
            "target_date",
            name="uq_flight_price_route_date",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    origin_iata: Mapped[str] = mapped_column(String(8), nullable=False, index=True)
    dest_iata: Mapped[str] = mapped_column(String(8), nullable=False, index=True)
    target_date: Mapped[date] = mapped_column(Date, nullable=False)
    provider: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default="serpapi",
        server_default="serpapi",
    )
    min_price_idr: Mapped[int] = mapped_column(BigInteger, nullable=False)
    median_price_idr: Mapped[int] = mapped_column(BigInteger, nullable=False)
    max_price_idr: Mapped[int] = mapped_column(BigInteger, nullable=False)
    cheapest_airline: Mapped[str | None] = mapped_column(String(128), nullable=True)
    stops: Mapped[int | None] = mapped_column(Integer, nullable=True)
    duration_min: Mapped[int | None] = mapped_column(Integer, nullable=True)
    raw_summary_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    fetched_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    expires_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        index=True,
    )


class FlightApiMonthlyUsage(Base):
    """Tracks monthly SerpApi query usage against the free-tier allowance."""

    __tablename__ = "flight_api_monthly_usage"

    # Quote column name because YEAR_MONTH is a reserved keyword in MySQL.
    year_month: Mapped[str] = mapped_column(
        "year_month",
        String(7),
        primary_key=True,
        quote=True,
    )
    calls_used: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
        server_default="0",
    )
    updated_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=True,
    )


class FlightEstimateHistory(Base):
    """Saved estimation runs for session history and instant restoration."""

    __tablename__ = "flight_estimate_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    username: Mapped[str] = mapped_column(String(128), nullable=False, index=True)
    origin_unit_key: Mapped[str] = mapped_column(String(64), nullable=False)
    origin_unit_name: Mapped[str] = mapped_column(String(255), nullable=False)
    dest_unit_key: Mapped[str] = mapped_column(String(64), nullable=False)
    dest_unit_name: Mapped[str] = mapped_column(String(255), nullable=False)
    origin_iata: Mapped[str] = mapped_column(String(8), nullable=False)
    dest_iata: Mapped[str] = mapped_column(String(8), nullable=False)
    mode: Mapped[str] = mapped_column(String(16), nullable=False)
    trip_direction: Mapped[str] = mapped_column(String(16), nullable=False)
    pax: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    target_date: Mapped[date] = mapped_column(Date, nullable=False)
    one_way_per_pax_idr: Mapped[int] = mapped_column(BigInteger, nullable=False)
    grand_total_idr: Mapped[int] = mapped_column(BigInteger, nullable=False)
    result_json: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
        index=True,
    )
