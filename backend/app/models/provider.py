"""Public provider data and quotas. Nothing here belongs to an account."""

from sqlalchemy import JSON, Column, DateTime, Integer, String, func

from app.db.base import Base


class DiscoveryCache(Base):
    __tablename__ = "discovery_cache"
    key = Column(String(160), primary_key=True)
    data = Column(JSON, nullable=False)
    stored_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )


class ProviderUsage(Base):
    __tablename__ = "provider_usage"
    key = Column(String(60), primary_key=True)
    calls = Column(Integer, nullable=False, default=0)
