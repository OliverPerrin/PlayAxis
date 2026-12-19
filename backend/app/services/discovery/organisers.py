"""Organiser websites from a Google search through SerpAPI's free plan.

These are links to clubs and organisers. They are never presented as dated
events and never plotted on the map.
"""

import asyncio
import hashlib
from urllib.parse import urlparse

import httpx
from fastapi import HTTPException
from sqlalchemy import update
from sqlalchemy.exc import IntegrityError

from app.core.cache import cache
from app.core.config import settings
from app.core.time import timestamp, utc_now
from app.db.session import SessionLocal
from app.models import ProviderUsage
from app.services.discovery.query import LocalSearch
from app.services.provider_http import provider_client

API = "https://serpapi.com"
MAX_LINKS = 10


def reserve_search() -> None:
    """Count one search against this month's allowance before sending it."""
    key = f"serpapi:{utc_now():%Y-%m}"
    with SessionLocal() as db:
        if db.get(ProviderUsage, key) is None:
            db.add(ProviderUsage(key=key, calls=0))
            try:
                db.commit()
            except IntegrityError:
                # Another worker opened this month's counter first.
                db.rollback()
        reserved = db.execute(
            update(ProviderUsage)
            .where(
                ProviderUsage.key == key,
                ProviderUsage.calls < settings.LOCAL_SEARCH_MONTHLY_LIMIT,
            )
            .values(calls=ProviderUsage.calls + 1)
        )
        db.commit()
    if reserved.rowcount != 1:
        raise HTTPException(
            503,
            "The free event-search allowance has been used for this month. Community sessions and saved plans are still available.",
        )


async def check_free_plan(client) -> None:
    """Refuse to spend money: the key must be on a free plan with searches left."""
    key = "serp:free-status"
    account = await cache.get(key)
    if account is None:
        response = await client.get(
            f"{API}/account", params={"api_key": settings.SERPAPI_API_KEY}
        )
        response.raise_for_status()
        account = response.json()
        await cache.set(key, account, 3600)
    if float(account.get("plan_monthly_price") or 0) > 0:
        raise HTTPException(
            503,
            "This event-search key is not on a free plan. Community sessions remain available.",
        )
    remaining = account.get("total_searches_left", account.get("plan_searches_left"))
    if int(remaining or 0) <= 0:
        raise HTTPException(
            503, "The event provider’s free allowance is temporarily exhausted."
        )


async def find_organisers(search: LocalSearch) -> dict:
    topic = "local" if search.sport == "all" else search.sport
    text = f"{topic} clubs organised events {search.city} {search.country}"
    in_britain_or_ireland = search.country in {"United Kingdom", "Ireland", ""}
    try:
        async with provider_client(timeout=22) as client:
            await check_free_plan(client)
            await asyncio.to_thread(reserve_search)
            response = await client.get(
                f"{API}/search.json",
                params={
                    "api_key": settings.SERPAPI_API_KEY,
                    "engine": "google",
                    "q": text.strip(", "),
                    "hl": "en",
                    "gl": "uk" if in_britain_or_ireland else "us",
                },
            )
            response.raise_for_status()
            data = response.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(
            503, "Local event search could not be reached. Please try again shortly."
        ) from exc
    if data.get("error"):
        raise HTTPException(
            503, "Local event search is temporarily unavailable. Please try later."
        )
    return {
        "events": [],
        "organisers": organiser_links(data.get("organic_results") or [], search),
        "source": "Google Search via SerpAPI",
        "updated_at": timestamp(),
        "cached": False,
        "coverage": "Related organiser websites for your search. Check their calendars for dates, venues and entry details.",
    }


def organiser_links(results: list[dict], search: LocalSearch) -> list[dict]:
    """Keep the first web link to each page, dropping unsafe schemes."""
    links = {}
    for result in results:
        url = result.get("link") or ""
        parsed = urlparse(url)
        if parsed.scheme not in {"http", "https"} or not parsed.hostname:
            continue
        links.setdefault(
            url,
            {
                "id": "organiser-" + hashlib.sha256(url.encode()).hexdigest()[:24],
                "name": result.get("title") or parsed.hostname,
                "url": url,
                "domain": parsed.hostname.removeprefix("www."),
                "description": result.get("snippet") or "",
                "search_area": search.city,
                "sport": search.sport,
            },
        )
    return list(links.values())[:MAX_LINKS]
