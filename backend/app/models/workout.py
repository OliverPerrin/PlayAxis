from sqlalchemy import (
    JSON,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    func,
)

from app.db.base import Base


class Workout(Base):
    __tablename__ = "workouts"
    __table_args__ = (Index("ix_workouts_user_id_started_at", "user_id", "started_at"),)

    id = Column(Integer, primary_key=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    sport = Column(String(32), index=True, nullable=False)
    started_at = Column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    duration_sec = Column(Integer, nullable=False)
    distance_m = Column(Float)
    elevation_m = Column(Float)
    avg_power_w = Column(Float)
    avg_hr = Column(Integer)
    # The measurement system the member logged in, for example {"system": "metric"}.
    units = Column(JSON)
    raw_metrics = Column(JSON)
    notes = Column(String)
    created_at = Column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
