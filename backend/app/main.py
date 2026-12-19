import os
import subprocess
import sys
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

from app import models  # noqa: F401  Registers every table before create_all.
from app.api.v1.router import api_router
from app.core.config import BACKEND_DIR, settings
from app.db.base import Base
from app.db.session import DB_KIND, engine
from app.services.provider_http import provider_http_lifespan

VERSION = "3.0.0"
ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "https://playaxis.netlify.app",
]


def prepare_database() -> None:
    """Migrate on startup when asked to. Otherwise only create local SQLite tables."""
    if os.getenv("RUN_MIGRATIONS") == "1":
        subprocess.check_call(
            [sys.executable, "-m", "alembic", "upgrade", "head"], cwd=BACKEND_DIR
        )
    elif DB_KIND == "sqlite":
        Base.metadata.create_all(bind=engine)


@asynccontextmanager
async def lifespan(_: FastAPI):
    prepare_database()
    async with provider_http_lifespan():
        yield


def create_app() -> FastAPI:
    application = FastAPI(title="PlayAxis API", version=VERSION, lifespan=lifespan)
    origins = list(ORIGINS)
    if settings.FRONTEND_URL:
        origins.append(settings.FRONTEND_URL.rstrip("/"))
    application.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization"],
    )
    application.add_middleware(GZipMiddleware, minimum_size=1000, compresslevel=5)
    application.include_router(api_router, prefix="/api/v1")

    @application.get("/healthz")
    @application.get("/api/v1/healthz")
    def health():
        return {"ok": True, "db": DB_KIND, "version": VERSION}

    return application


app = create_app()
