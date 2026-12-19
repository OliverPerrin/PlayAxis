"""Places, weather and live streams."""

import json
import time
from pathlib import Path

from fastapi import HTTPException

from app.core.config import settings
from app.services import lichess, place_cache, places, weather


def test_places_use_labelled_last_good_data_during_provider_outage(client, monkeypatch):
    key = "places:51.507:-0.128:700"
    saved = {
        "places": [
            {
                "id": "osm-node-1",
                "name": "Mapped court",
                "latitude": 51.507,
                "longitude": -0.128,
            }
        ],
        "source": "OpenStreetMap",
        "updated_at": "2026-09-22T08:00:00+00:00",
        "radius": 700,
        "limited": False,
    }
    place_cache.write(key, saved)
    file = next(Path(settings.PLACE_CACHE_DIR).glob("*.json"))
    record = json.loads(file.read_text())
    record["saved_at"] = time.time() - 7200
    file.write_text(json.dumps(record))

    async def unavailable(*args, **kwargs):
        raise HTTPException(503, "Busy")

    monkeypatch.setattr(places, "get_json", unavailable)
    response = client.get("/api/v1/places?lat=51.507&lon=-0.128&radius=700")
    assert response.status_code == 200
    assert response.json()["stale"] is True
    assert response.json()["updated_at"] == saved["updated_at"]
    assert response.json()["places"][0]["name"] == "Mapped court"


def test_weather_returns_remote_location_offset(client, monkeypatch):
    async def fake(*args, **kwargs):
        return {
            "utc_offset_seconds": -14400,
            "current": {
                "temperature_2m": 20,
                "wind_speed_10m": 0,
                "weather_code": 0,
                "time": "2026-09-22T04:30",
            },
            "hourly": {
                "time": ["2026-09-22T05:00"],
                "temperature_2m": [21],
                "weather_code": [0],
            },
        }

    monkeypatch.setattr(weather, "get_json", fake)
    result = client.get("/api/v1/weather?lat=40&lon=-73&hourly=true&hours=1").json()
    assert result["current"]["observation_time"].endswith("-04:00")
    assert result["hourly"][0]["time"].endswith("-04:00")


def test_live_chess_uses_actual_lowercase_channel_keys(client, monkeypatch):
    async def fake(*args, **kwargs):
        return {
            "blitz": {
                "gameId": "abcdefgh",
                "user": {"name": "Player"},
                "rating": 2000,
                "color": "white",
            }
        }

    monkeypatch.setattr(lichess, "get_json", fake)
    data = client.get("/api/v1/streams").json()
    assert len(data["data"]) == 1
    assert data["data"][0]["channel"] == "blitz"
    assert data["data"][0]["embed_url"] == "https://lichess.org/tv/blitz/frame"
