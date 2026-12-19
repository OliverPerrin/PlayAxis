"""The combined fixture catalogue behind the calendar and overview."""

from fastapi import HTTPException

from app.core.cache import cache
from app.services import catalogue
from app.services.leagues.registry import LEAGUES


def test_events_keep_partial_failure_visible(client, monkeypatch):
    async def fake(key):
        if key == "nhl":
            raise HTTPException(503, "Unavailable")
        return {
            "upcoming": [{"id": key, "name": key, "start": "2027-01-01T00:00:00Z"}],
            "source": key,
            "coverage": "Fixture sample",
            "limited": True,
        }

    monkeypatch.setattr(catalogue, "league_events", fake)
    response = client.get("/api/v1/events?limit=2")
    assert response.status_code == 200
    assert response.json()["unavailable"] == ["nhl"]
    assert response.json()["total"] == 6 and len(response.json()["events"]) == 2
    assert client.get("/api/v1/events?sport=nhl").status_code == 503


def test_fixture_pagination_reuses_one_catalogue(client, monkeypatch):
    cache._store.clear()
    calls = []

    async def fake(key):
        calls.append(key)
        return {
            "upcoming": [
                {
                    "id": str(i),
                    "name": f"Race {i}",
                    "start": f"2027-01-{i+1:02d}T12:00:00Z",
                }
                for i in range(5)
            ],
            "source": "Test source",
            "coverage": "Full fixtures",
            "limited": False,
        }

    monkeypatch.setattr(catalogue, "league_events", fake)
    first = client.get("/api/v1/events?sport=f1&limit=2&page=1").json()
    second = client.get("/api/v1/events?sport=f1&limit=2&page=2").json()
    assert first["total"] == second["total"] == 5
    assert first["updated_at"] == second["updated_at"]
    assert calls == ["f1"]
    assert set(e["id"] for e in first["events"]).isdisjoint(
        e["id"] for e in second["events"]
    )


def test_home_highlights_preserve_league_diversity_without_full_schedule(
    client, monkeypatch
):
    cache._store.clear()
    calls = []

    async def fake(key):
        calls.append(key)
        return {
            "upcoming": [
                {
                    "id": f"{key}-{i}",
                    "league": key,
                    "sport": key,
                    "name": f"Fixture {i}",
                    "start": f"2027-01-{i + 1:02d}T12:00:00Z",
                }
                for i in range(20)
            ],
            "source": key,
            "coverage": "Full schedule",
            "limited": False,
        }

    monkeypatch.setattr(catalogue, "league_events", fake)
    response = client.get(
        "/api/v1/events?highlights=true", headers={"Accept-Encoding": "gzip"}
    )
    assert response.status_code == 200
    assert response.headers["content-encoding"] == "gzip"
    assert "Accept-Encoding" in response.headers["vary"]
    highlights = response.json()
    assert len(highlights["events"]) == highlights["total"] == len(LEAGUES)
    assert all(event["id"].endswith("-0") for event in highlights["events"])
    full = client.get("/api/v1/events?limit=200").json()
    assert full["total"] == len(LEAGUES) * 20
    assert len(calls) == len(LEAGUES)
    assert highlights["sources"] == full["sources"]
