from sqlalchemy import (
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    UniqueConstraint,
    func,
)

from app.db.base import Base


class SessionEvent(Base):
    __tablename__ = "session_events"
    id = Column(Integer, primary_key=True)
    host_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    club_id = Column(Integer, ForeignKey("clubs.id"), nullable=True, index=True)
    title = Column(String(160), nullable=False)
    sport = Column(String(40), nullable=False)
    description = Column(String(3000), nullable=False)
    city = Column(String(100), nullable=False)
    venue = Column(String(180), nullable=False)
    starts_at = Column(DateTime(timezone=True), nullable=False, index=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )


class SessionAttendee(Base):
    __tablename__ = "session_attendees"
    id = Column(Integer, primary_key=True)
    session_id = Column(
        Integer, ForeignKey("session_events.id"), nullable=False, index=True
    )
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    __table_args__ = (UniqueConstraint("session_id", "user_id"),)
