"""Live Twitch broadcasts by category, using server-side app credentials."""

import asyncio

import httpx
from fastapi import HTTPException

from app.core.cache import cache
from app.core.config import settings
from app.core.time import timestamp
from app.services.provider_http import provider_client

SOURCE = "Twitch"
TOKEN_KEY = "twitch:app_token"
CATEGORIES = {
    "sports": ["Sports"],
    "esports": ["Counter-Strike", "League of Legends", "VALORANT"],
    "counter-strike": ["Counter-Strike"],
    "league-of-legends": ["League of Legends"],
    "valorant": ["VALORANT"],
}

_token_lock = asyncio.Lock()


async def app_token() -> str:
    if token := await cache.get(TOKEN_KEY):
        return token
    async with _token_lock:
        if token := await cache.get(TOKEN_KEY):
            return token
        if not settings.TWITCH_CLIENT_ID or not settings.TWITCH_CLIENT_SECRET:
            raise HTTPException(
                503, "Twitch is not connected. Live chess remains available."
            )
        try:
            async with provider_client(timeout=15) as client:
                response = await client.post(
                    "https://id.twitch.tv/oauth2/token",
                    data={
                        "client_id": settings.TWITCH_CLIENT_ID,
                        "client_secret": settings.TWITCH_CLIENT_SECRET,
                        "grant_type": "client_credentials",
                    },
                )
            response.raise_for_status()
            payload = response.json()
            token = payload["access_token"]
            lifetime = int(payload.get("expires_in", 3600))
        except (httpx.HTTPError, KeyError, ValueError) as exc:
            raise HTTPException(
                503, "Twitch could not connect. Try again shortly or watch live chess."
            ) from exc
        await cache.set(TOKEN_KEY, token, max(60, lifetime - 60))
        return token


async def request(path: str, params: list[tuple], ttl: int = 120) -> dict:
    async def fetch():
        token = await app_token()
        try:
            async with provider_client(timeout=15) as client:
                response = await client.get(
                    f"https://api.twitch.tv/helix/{path}",
                    params=params,
                    headers={
                        "Client-ID": settings.TWITCH_CLIENT_ID,
                        "Authorization": f"Bearer {token}",
                    },
                )
            response.raise_for_status()
            return response.json()
        except (httpx.HTTPError, ValueError) as exc:
            raise HTTPException(
                503, "Live broadcasts are temporarily unavailable. Please retry."
            ) from exc

    return await cache.get_or_set(f"twitch:{path}:{params}", ttl, fetch)


async def category_game_ids(category: str) -> list[str]:
    if category not in CATEGORIES:
        raise HTTPException(422, "Choose a supported broadcast category")
    names = [("name", name) for name in CATEGORIES[category]]
    games = await request("games", names, ttl=86400)
    return [game["id"] for game in games.get("data", [])]


def to_stream(row: dict) -> dict:
    thumbnail = row.get("thumbnail_url", "")
    return {
        "id": row["id"],
        "user_name": row["user_name"],
        "user_login": row["user_login"],
        "title": row["title"],
        "viewer_count": row["viewer_count"],
        "started_at": row["started_at"],
        "thumbnail_url": thumbnail.replace("{width}", "640").replace("{height}", "360"),
        "language": row.get("language"),
        "game_id": row["game_id"],
        "game_name": row.get("game_name"),
        "url": f"https://www.twitch.tv/{row['user_login']}",
    }


async def live_streams(category: str, limit: int, game_id: str | None = None) -> dict:
    game_ids = [game_id] if game_id else await category_game_ids(category)
    if not game_ids:
        return {"source": SOURCE, "data": [], "total": 0}
    params = [("first", limit), *(("game_id", id) for id in game_ids)]
    response = await request("streams", params)
    streams = [to_stream(row) for row in response.get("data", [])]
    return {
        "source": SOURCE,
        "category": category,
        "data": streams,
        "total": len(streams),
        "updated_at": timestamp(),
    }
