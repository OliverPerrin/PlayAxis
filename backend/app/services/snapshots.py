"""Public provider responses stored in the database, so they survive a restart."""

from datetime import timedelta

from sqlalchemy.exc import IntegrityError

from app.core.time import as_utc, utc_now
from app.db.session import SessionLocal
from app.models import DiscoveryCache

RETENTION = timedelta(days=30)


def read_with_age(key: str) -> tuple[dict | None, timedelta | None]:
    with SessionLocal() as db:
        row = db.get(DiscoveryCache, key)
        if row is None:
            return None, None
        return row.data, utc_now() - as_utc(row.stored_at)


def read(key: str, max_age: timedelta | None = None) -> dict | None:
    data, age = read_with_age(key)
    expired = age is not None and max_age is not None and age >= max_age
    return None if expired else data


def write(items: dict[str, dict]) -> None:
    """Insert or replace every snapshot in one transaction, pruning old ones."""
    with SessionLocal() as db:
        for final_attempt in (False, True):
            try:
                now = utc_now()
                stored = db.query(DiscoveryCache).filter(DiscoveryCache.key.in_(items))
                existing = {row.key: row for row in stored}
                for key, data in items.items():
                    row = existing.get(key)
                    if row is None:
                        db.add(DiscoveryCache(key=key, data=data, stored_at=now))
                    else:
                        row.data = data
                        row.stored_at = now
                db.query(DiscoveryCache).filter(
                    DiscoveryCache.stored_at < now - RETENTION
                ).delete()
                db.commit()
                return
            except IntegrityError:
                # Another worker may have inserted one of the snapshots first.
                db.rollback()
                if final_attempt:
                    raise
