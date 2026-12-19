from fastapi import APIRouter, Query

from app.services import lichess, twitch

router = APIRouter()


@router.get("")
async def list_streams(
    game_id: str | None = None,
    first: int = Query(12, ge=1, le=20),
    category: str = "chess",
):
    if category == "chess" and not game_id:
        return await lichess.live_games(first)
    return await twitch.live_streams(category, first, game_id)
