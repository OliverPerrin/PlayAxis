"""Ticketed event listings from Ticketmaster Discovery. Needs a free key."""

from datetime import UTC, datetime, time, timedelta
from urllib.parse import quote
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

import httpx
from fastapi import HTTPException

from app.core.cache import cache
from app.core.config import settings
from app.core.time import timestamp, utc_now
from app.services.discovery.query import LocalSearch
from app.services.pacing import RequestPacer
from app.services.provider_http import provider_client

SOURCE = "Ticketmaster"
API = "https://app.ticketmaster.com/discovery/v2"
RADIUS_KM = 30
DETAIL_SECONDS = 900
CLASSIFICATIONS = {"music": "music", "arts": "arts & theatre"}
UNCLASSIFIED = {"all", "gaming", "chess"}
BROAD_SEARCHES = {"sports", "all", "music", "arts"}
COUNTRY_CODES = {
    "United Kingdom": "GB",
    "United States": "US",
    "United States of America": "US",
    "Canada": "CA",
    "Ireland": "IE",
    "Australia": "AU",
    "France": "FR",
    "Germany": "DE",
    "Spain": "ES",
}

_pacer = RequestPacer(0.6)


def format_time(value: datetime) -> str:
    return value.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")


def date_window(search: LocalSearch) -> dict:
    """The searched dates as instants in the city's timezone, never in the past."""
    try:
        zone = ZoneInfo(search.tz)
    except (ZoneInfoNotFoundError, ValueError):
        zone = UTC
    now = utc_now()
    start = now
    if search.date_from:
        start = max(now, datetime.combine(search.date_from, time.min, zone))
    window = {"startDateTime": format_time(start)}
    if search.date_to:
        next_midnight = datetime.combine(
            search.date_to + timedelta(days=1), time.min, zone
        )
        window["endDateTime"] = format_time(
            next_midnight.astimezone(UTC) - timedelta(seconds=1)
        )
    return window


def search_params(search: LocalSearch) -> dict:
    params = {"size": 100, "sort": "date,asc", **date_window(search)}
    if search.lat is not None and search.lon is not None:
        params["latlong"] = f"{search.lat},{search.lon}"
        params["radius"] = RADIUS_KM
        params["unit"] = "km"
    else:
        params["city"] = search.city
    if search.sport not in UNCLASSIFIED:
        params["classificationName"] = CLASSIFICATIONS.get(search.sport, "sports")
    if search.sport not in BROAD_SEARCHES:
        params["keyword"] = search.sport
    if search.country in COUNTRY_CODES:
        params["countryCode"] = COUNTRY_CODES[search.country]
    return params


async def request(path: str, params: dict | None = None) -> httpx.Response:
    """Send one paced request. Callers hold the pacer's lock."""
    await _pacer.wait()
    async with provider_client(timeout=18) as client:
        response = await client.get(
            f"{API}/{path}.json",
            params={"apikey": settings.TICKETMASTER_API_KEY, **(params or {})},
        )
    _pacer.mark()
    return response


async def find_events(search: LocalSearch) -> dict:
    async with _pacer.lock:
        try:
            response = await request("events", search_params(search))
            response.raise_for_status()
            data = response.json()
        except (httpx.HTTPError, ValueError) as exc:
            raise HTTPException(
                503, "Ticketed event listings are temporarily unavailable."
            ) from exc
    events = [
        to_event(row, search) for row in (data.get("_embedded") or {}).get("events", [])
    ]
    return {
        "events": events,
        "total": data.get("page", {}).get("totalElements", len(events)),
        "source": SOURCE,
        "updated_at": timestamp(),
        "cached": False,
        "coverage": "Ticketed events near the selected city. Availability and entry details are confirmed by the organiser.",
    }


async def event_detail(event_id: str) -> dict:
    key = f"ticketmaster-detail:{event_id}"
    if found := await cache.get(key):
        return found
    async with _pacer.lock:
        if found := await cache.get(key):
            return found
        try:
            response = await request(f"events/{quote(event_id, safe='')}")
            if response.status_code == 404:
                raise HTTPException(404, "The organiser listing is no longer available")
            response.raise_for_status()
            event = to_event(response.json())
        except (httpx.HTTPError, ValueError, KeyError) as exc:
            raise HTTPException(
                503, "The organiser listing could not be refreshed just now."
            ) from exc
        await cache.set(key, event, DETAIL_SECONDS)
        return event


def start_and_date_text(start: dict) -> tuple[str | None, str | None]:
    """An exact start only when one is confirmed, otherwise the date as text."""
    if start.get("dateTBD") or start.get("dateTBA"):
        return None, "Date to be confirmed"
    if start.get("timeTBA") or not start.get("dateTime"):
        return None, start.get("localDate")
    return start["dateTime"], None


def coordinates(venue: dict) -> tuple[float | None, float | None]:
    try:
        location = venue["location"]
        return float(location["latitude"]), float(location["longitude"])
    except (KeyError, ValueError, TypeError):
        return None, None


def price_range(row: dict) -> str | None:
    prices = row.get("priceRanges")
    if not prices:
        return None
    price = prices[0]
    return f"{price.get('currency', '')} {price.get('min')} to {price.get('max')}"


def to_event(row: dict, search: LocalSearch | None = None) -> dict:
    """Normalize a listing, filling gaps in its place from the search, if any."""
    search = search or LocalSearch(city="")
    dates = row.get("dates", {})
    start, date_text = start_and_date_text(dates.get("start", {}))
    venue = (row.get("_embedded", {}).get("venues") or [{}])[0]
    latitude, longitude = coordinates(venue)
    category = (row.get("classifications") or [{}])[0]
    # The closest match to the width of an event card.
    image = min(
        row.get("images") or [{}], key=lambda image: abs(image.get("width", 0) - 900)
    )
    return {
        "id": f"tm-{row['id']}",
        "name": row["name"],
        "title": row["name"],
        "description": row.get("info") or row.get("pleaseNote"),
        "url": row.get("url"),
        "start": start,
        "date_text": date_text,
        "venue": venue.get("name"),
        "city": venue.get("city", {}).get("name") or search.city,
        "country": venue.get("country", {}).get("name") or search.country,
        "latitude": latitude,
        "longitude": longitude,
        "source": SOURCE,
        "sport": category.get("genre", {}).get("name") or search.sport,
        "category": category.get("segment", {}).get("name"),
        "image": image.get("url"),
        "status": dates.get("status", {}).get("code"),
        "price": price_range(row),
        "event_type": "external",
    }
