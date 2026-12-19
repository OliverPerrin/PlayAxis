"""Featured live chess games from Lichess. No key needed."""

from app.core.time import timestamp
from app.services.provider_http import get_json

CHANNELS = {"blitz", "rapid", "bullet", "classical", "chess960", "ultraBullet"}


async def live_games(limit: int) -> dict:
    channels = await get_json("https://lichess.org/api/tv/channels", ttl=60)
    games = [
        {
            "id": game["gameId"],
            "title": f"{channel.capitalize()} chess",
            "user_name": (game.get("user") or {}).get("name", "Anonymous"),
            "rating": game.get("rating"),
            "url": f"https://lichess.org/{game['gameId']}",
            "embed_url": f"https://lichess.org/tv/{channel}/frame",
            "channel": channel,
        }
        for channel, game in channels.items()
        if channel in CHANNELS
    ]
    return {"source": "Lichess", "updated_at": timestamp(), "data": games[:limit]}
