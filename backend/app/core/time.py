"""Timezone helpers shared by endpoints and provider adapters."""

from datetime import UTC, datetime
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import HTTPException


def utc_now() -> datetime:
    return datetime.now(UTC)


def timestamp() -> str:
    return utc_now().isoformat()


def as_utc(value: datetime) -> datetime:
    """Label a naive datetime as UTC. SQLite returns stored instants without one."""
    return value.replace(tzinfo=UTC) if value.tzinfo is None else value


def parse_zone(name: str) -> ZoneInfo:
    try:
        return ZoneInfo(name)
    except (ZoneInfoNotFoundError, ValueError) as exc:
        raise HTTPException(422, "Unknown timezone") from exc
