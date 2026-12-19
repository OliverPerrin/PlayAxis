"""One searchable list of upcoming fixtures across every league."""

import asyncio
from functools import partial

from fastapi import HTTPException

from app.core.cache import cache
from app.core.time import timestamp
from app.services.leagues.registry import LEAGUES, league_events

LEAGUE_TIMEOUT_SECONDS = 25
COMPLETE_SECONDS = 120
PARTIAL_SECONDS = 30
SEARCHED_FIELDS = ("name", "sport", "league", "city", "country", "venue")


async def build_catalogue(league: str | None) -> dict:
    """Combine league feeds. One failed feed is reported without hiding the rest."""
    keys = [league] if league else list(LEAGUES)
    results = await asyncio.gather(
        *(asyncio.wait_for(league_events(k), LEAGUE_TIMEOUT_SECONDS) for k in keys),
        return_exceptions=True,
    )
    feeds = [result for result in results if isinstance(result, dict)]
    if not feeds:
        if isinstance(results[0], HTTPException):
            raise results[0]
        raise HTTPException(
            503, "Event feeds are temporarily unavailable. Please try again."
        )
    events = {event["id"]: event for feed in feeds for event in feed["upcoming"]}
    return {
        "events": sorted(events.values(), key=lambda e: e.get("start") or ""),
        "sources": [
            {
                "name": feed["source"],
                "coverage": feed["coverage"],
                "limited": feed["limited"],
            }
            for feed in feeds
        ],
        "unavailable": [
            key for key, result in zip(keys, results) if not isinstance(result, dict)
        ],
        "updated_at": timestamp(),
    }


def cache_seconds(catalogue: dict) -> int:
    """Retry sooner when a feed is missing."""
    return PARTIAL_SECONDS if catalogue["unavailable"] else COMPLETE_SECONDS


async def get_catalogue(league: str | None = None) -> dict:
    """The current catalogue, shared by every page and filter of a search."""
    return await cache.get_or_set(
        f"catalogue:{league or 'all'}", cache_seconds, partial(build_catalogue, league)
    )


def matching(events: list[dict], query: str) -> list[dict]:
    """Events whose details contain every word of the query."""
    words = query.casefold().split()

    def text(event):
        return " ".join(str(event.get(f) or "") for f in SEARCHED_FIELDS).casefold()

    return [event for event in events if all(word in text(event) for word in words)]


def within(events: list[dict], south, north, west, east) -> list[dict]:
    """Events with known coordinates inside the map bounds."""
    return [
        event
        for event in events
        if event.get("latitude") is not None
        and event.get("longitude") is not None
        and south <= event["latitude"] <= north
        and west <= event["longitude"] <= east
    ]


def next_per_league(events: list[dict]) -> list[dict]:
    """The earliest event in each league, for the overview page."""
    leagues = {}
    for event in events:
        leagues.setdefault(event.get("league"), event)
    return list(leagues.values())
