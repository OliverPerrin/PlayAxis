from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, func

from app.db.base import Base


class Goal(Base):
    __tablename__ = "goals"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    title = Column(String(120), nullable=False)
    sport = Column(String(40), nullable=True)
    metric = Column(String(30), nullable=False)
    target = Column(Float, nullable=False)
    period = Column(String(20), nullable=False, default="weekly")
    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
