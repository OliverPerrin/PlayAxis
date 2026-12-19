"""Offline test setup. No test reads provider keys or a real database.

Settings are read when the app is imported, so the environment has to be
isolated here, before any test module imports it.
"""

import os
import tempfile

import pytest

_directory = tempfile.TemporaryDirectory(prefix="playaxis-tests-")
os.environ.update(
    DATABASE_URL=f"sqlite:///{_directory.name}/test.db",
    PLACE_CACHE_DIR=f"{_directory.name}/places",
    SECRET_KEY="test-only-playaxis-secret-not-used-in-production",
    RUN_MIGRATIONS="0",
    FOOTBALL_DATA_API_KEY="",
    BALLDONTLIE_API_KEY="",
    TICKETMASTER_API_KEY="",
    TWITCH_CLIENT_ID="",
    TWITCH_CLIENT_SECRET="",
    SERPAPI_API_KEY="",
)

from fastapi.testclient import TestClient  # noqa: E402

from app.core.cache import cache  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as client:
        yield client


@pytest.fixture(autouse=True)
def empty_cache():
    cache._store.clear()


def sign_up(client, name):
    """Register a member and return the headers that identify them."""
    password = "A-valid-password-123"
    response = client.post(
        "/api/v1/auth/register",
        json={
            "username": name,
            "email": f"{name}@example.com",
            "password": password,
        },
    )
    assert response.status_code == 200, response.text
    token = client.post(
        "/api/v1/auth/login", json={"username": name, "password": password}
    ).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
