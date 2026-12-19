"""Local event search and its organiser-website fallback."""

import httpx

from app.core.cache import cache
from app.core.config import settings


def test_organiser_fallback_keeps_websites_separate_from_events(client, monkeypatch):
    cache._store.clear()
    monkeypatch.setattr(settings, "SERPAPI_API_KEY", "test-key")
    monkeypatch.setattr(settings, "TICKETMASTER_API_KEY", "")
    seen = []

    async def response(self, url, **kwargs):
        seen.append((url, kwargs.get("params", {})))
        payload = (
            {"plan_monthly_price": 0, "total_searches_left": 20}
            if url.endswith("/account")
            else {
                "organic_results": [
                    {
                        "title": "Local cycling club",
                        "link": "https://example.org/rides",
                        "snippet": "Weekly rides",
                    },
                    {"title": "Duplicate", "link": "https://example.org/rides"},
                    {"title": "Unsafe", "link": "javascript:alert(1)"},
                ]
            }
        )
        return httpx.Response(200, json=payload, request=httpx.Request("GET", url))

    monkeypatch.setattr(httpx.AsyncClient, "get", response)
    route = "/api/v1/discovery/events?city=Testville&sport=cycling"
    result = client.get(route)
    assert result.status_code == 200, result.text
    data = result.json()
    assert data["events"] == [] and len(data["organisers"]) == 1
    assert (
        "start" not in data["organisers"][0] and "latitude" not in data["organisers"][0]
    )
    assert seen[-1][1]["engine"] == "google"
    assert client.get(route).json()["cached"] is True
    assert len(seen) == 2


def test_ticketmaster_date_filter_precedes_result_limit_and_supports_music(
    client, monkeypatch
):
    monkeypatch.setattr(settings, "TICKETMASTER_API_KEY", "test-key")
    seen = []

    async def response(self, url, **kwargs):
        seen.append(kwargs["params"])
        return httpx.Response(
            200,
            json={
                "_embedded": {
                    "events": [
                        {
                            "id": "music-test",
                            "name": "Evening music",
                            "url": "https://example.org/music",
                            "dates": {"start": {"dateTime": "2027-07-03T18:00:00Z"}},
                            "classifications": [{"genre": {"name": "Music"}}],
                        }
                    ]
                }
            },
            request=httpx.Request("GET", url),
        )

    monkeypatch.setattr(httpx.AsyncClient, "get", response)
    route = "/api/v1/discovery/events?city=Musicville&sport=music&tz=Europe/London&date_from=2027-07-03&date_to=2027-07-04"
    result = client.get(route)
    assert result.status_code == 200, result.text
    assert result.json()["events"][0]["name"] == "Evening music"
    assert seen[0]["classificationName"] == "music"
    assert seen[0]["startDateTime"] == "2027-07-02T23:00:00Z"
    assert seen[0]["endDateTime"] == "2027-07-04T22:59:59Z"
    assert (
        client.get(
            route.replace("date_to=2027-07-04", "date_to=2027-07-01")
        ).status_code
        == 422
    )
