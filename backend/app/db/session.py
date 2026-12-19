"""The application's single database engine and session factory."""

from collections.abc import Iterator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings
from app.db.url import database_url

DATABASE_URL = database_url(settings.DATABASE_URL)
DB_KIND = "postgresql" if DATABASE_URL.startswith("postgresql") else "sqlite"

# The managed database can close idle SSL connections while the app is asleep.
# Replace stale pooled connections before handing them to a request.
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if DB_KIND == "sqlite" else {},
    pool_pre_ping=True,
)
SessionLocal = sessionmaker(bind=engine, autoflush=False)


def get_db() -> Iterator[Session]:
    with SessionLocal() as db:
        yield db
