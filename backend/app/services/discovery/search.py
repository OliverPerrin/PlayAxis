"""Choose a source for each local search, and keep its results for a day."""

import asyncio
import hashlib
from datetime import timedelta

from fastapi import HTTPException

from app.core.config import settings
from app.services import snapshots
from app.services.discovery import organisers, ticketmaster
from app.services.discovery.query import LocalSearch

SEARCH_AGE = timedelta(hours=24)
DETAIL_AGE = timedelta(minutes=15)
# Labels the client sends for a map position that has no city name.
UNNAMED_AREAS = {"Your location", "this area"}

_organiser_lock = asyncio.Lock()


def event_key(event_id: str) -> str:
    return f"event:{event_id}"


async def local_events(search: LocalSearch) -> dict:
    digest = hashlib.sha256(search.cache_text().encode()).hexdigest()
    key = f"search:v2:{digest}"

    async def stored():
        found = await asyncio.to_thread(snapshots.read, key, SEARCH_AGE)
        return {**found, "cached": True} if found else None

    if found := await stored():
        return found
    if settings.TICKETMASTER_API_KEY:
        try:
            result = await ticketmaster.find_events(search)
        except HTTPException:
            result = {"events": []}  # Organiser websites may still help.
        if result["events"]:
            details = {event_key(event["id"]): event for event in result["events"]}
            await asyncio.to_thread(snapshots.write, {**details, key: result})
            return result
    if search.city in UNNAMED_AREAS:
        return {
            "events": [],
            "source": ticketmaster.SOURCE,
            "coverage": "No matching ticketed events in this area. Try searching by city to include other organisers.",
        }
    if not settings.SERPAPI_API_KEY:
        raise HTTPException(
            503,
            "External local-event search is not configured. You can still organise and join community sessions.",
        )
    async with _organiser_lock:
        if found := await stored():
            return found
        result = await organisers.find_organisers(search)
        await asyncio.to_thread(snapshots.write, {key: result})
        return result


async def local_event_detail(event_id: str) -> dict:
    """The stored listing, refreshed from Ticketmaster once it is a little old."""
    key = event_key(event_id)
    stored, age = await asyncio.to_thread(snapshots.read_with_age, key)
    can_refresh = event_id.startswith("tm-") and settings.TICKETMASTER_API_KEY
    if can_refresh and (age is None or age > DETAIL_AGE):
        try:
            event = await ticketmaster.event_detail(event_id.removeprefix("tm-"))
        except HTTPException as exc:
            if stored and exc.status_code != 404:
                return {**stored, "stale": True}
            raise
        await asyncio.to_thread(snapshots.write, {key: event})
        return event
    if stored:
        return stored
    raise HTTPException(
        404,
        "This listing is no longer cached. Search local events again to refresh it.",
    )
