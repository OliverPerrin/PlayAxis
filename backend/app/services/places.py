"""Mapped sports places near a point, from OpenStreetMap's Overpass API.

The public servers are often busy, so a search tries several and falls back to
the last good result, labelled as stale.
"""

import asyncio
import math
import time

from fastapi import HTTPException

from app.core.cache import cache
from app.core.config import settings
from app.core.time import timestamp
from app.services import place_cache
from app.services.provider_http import get_json

SOURCE = "OpenStreetMap"
BRITAIN_AND_IRELAND = "https://overpass.atownsend.org.uk/api/interpreter"
WORLDWIDE = [
    "https://overpass.private.coffee/api/interpreter",
    "https://overpass-api.de/api/interpreter",
]
KINDS = "sports_centre|pitch|swimming_pool|fitness_centre|track|stadium|park|recreation_ground"
MAX_RESULTS = 100
FRESH_SECONDS = 3600
BUSY_SECONDS = 30
HOST_TIMEOUT_SECONDS = 14
SEARCH_TIMEOUT_SECONDS = 28
BUSY_MESSAGE = "Nearby place search is temporarily busy. The map still works. Please retry in a moment or search a smaller area."


def overpass_hosts(lat: float, lon: float) -> list[str]:
    if settings.OVERPASS_API_URL:
        return [settings.OVERPASS_API_URL]
    in_region = 49.5 <= lat <= 61 and -11 <= lon <= 2
    return [BRITAIN_AND_IRELAND, *WORLDWIDE] if in_region else WORLDWIDE


def is_complete(data) -> bool:
    """Overpass reports a query it gave up on as a success with a remark."""
    return isinstance(data.get("elements"), list) and not data.get("remark")


async def query_overpass(lat: float, lon: float, radius: int) -> list[dict] | None:
    query = (
        f"[out:json][timeout:10];nwr(around:{radius},{lat},{lon})"
        f'[name][leisure~"^({KINDS})$"];out center tags {MAX_RESULTS};'
    )
    deadline = time.monotonic() + SEARCH_TIMEOUT_SECONDS
    for host in overpass_hosts(lat, lon):
        remaining = min(HOST_TIMEOUT_SECONDS, deadline - time.monotonic())
        if remaining <= 0:
            break
        try:
            data = await asyncio.wait_for(
                get_json(
                    host,
                    {"data": query},
                    ttl=FRESH_SECONDS,
                    method="POST",
                    is_valid=is_complete,
                ),
                timeout=remaining,
            )
        except (TimeoutError, HTTPException):
            continue
        # The regional server cannot show that a place outside its area is empty.
        if data["elements"] or host != BRITAIN_AND_IRELAND:
            return data["elements"]
    return None


def to_place(element: dict) -> dict | None:
    """Describe a public place, or None if it is private or has no position."""
    tags = element.get("tags", {})
    position = element.get("center", element)
    lat, lon = position.get("lat"), position.get("lon")
    if lat is None or lon is None or not (math.isfinite(lat) and math.isfinite(lon)):
        return None
    if tags.get("access") in {"private", "no"}:
        return None
    osm_type, osm_id = element["type"], element["id"]
    address = [tags.get("addr:street"), tags.get("addr:city")]
    return {
        "id": f"osm-{osm_type}-{osm_id}",
        "name": tags.get("name"),
        "latitude": lat,
        "longitude": lon,
        "sport": tags.get("sport", "").replace(";", ", "),
        "kind": tags.get("leisure", "").replace("_", " "),
        "address": ", ".join(filter(None, address)),
        "city": tags.get("addr:city"),
        "opening_hours": tags.get("opening_hours"),
        "access": tags.get("access"),
        "fee": tags.get("fee"),
        "url": f"https://www.openstreetmap.org/{osm_type}/{osm_id}",
        "source": SOURCE,
    }


async def nearby_places(lat: float, lon: float, radius: int) -> dict:
    key = f"places:{lat:.3f}:{lon:.3f}:{radius}"
    busy_key = f"{key}:busy"
    if (found := await cache.get(key)) is not None:
        return found
    saved, age = await asyncio.to_thread(place_cache.read, key) or (None, None)
    if saved and age < FRESH_SECONDS:
        return saved

    elements = None
    if not await cache.get(busy_key):
        elements = await query_overpass(lat, lon, radius)
        if elements is None:
            await cache.set(busy_key, True, BUSY_SECONDS)
    if elements is None:
        if saved:
            return {**saved, "stale": True}
        raise HTTPException(503, BUSY_MESSAGE)

    result = {
        "places": [place for place in map(to_place, elements) if place],
        "source": SOURCE,
        "updated_at": timestamp(),
        "radius": radius,
        "limited": len(elements) >= MAX_RESULTS,
    }
    await cache.set(key, result, FRESH_SECONDS)
    await asyncio.to_thread(place_cache.write, key, result)
    return result
