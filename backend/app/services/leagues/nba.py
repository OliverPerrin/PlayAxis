"""NBA fixtures and derived team records from BALLDONTLIE. Needs a free key.

The free plan has games but no standings, so records are counted from completed
regular-season games. At five requests a minute a full season takes a few
minutes to download, which happens in the background and is stored.
"""

import asyncio
import hashlib
import json
import logging
import time
from datetime import timedelta

import httpx
from fastapi import HTTPException

from app.core.config import settings
from app.core.time import timestamp, utc_now
from app.services import snapshots
from app.services.leagues.common import match, standings_table
from app.services.pacing import RequestPacer
from app.services.provider_http import provider_client

SOURCE = "BALLDONTLIE"
COVERAGE = (
    "Up to 100 recent and upcoming games in a 40-day window; complete team records"
)
API = "https://api.balldontlie.io/v1"
COLUMNS = ["Team", "Conference", "Division", "Played", "Win", "Loss", "PCT"]
MAX_PAGES = 20
RETRY_AFTER_SECONDS = 120

logger = logging.getLogger(__name__)

# The free plan allows five requests a minute.
_pacer = RequestPacer(12.6)
_refreshes: dict[int, asyncio.Task] = {}
_failed_at: dict[int, float] = {}


async def request(path: str, params: dict | None = None) -> dict:
    if not settings.BALLDONTLIE_API_KEY:
        raise HTTPException(503, "NBA data is not connected on this server.")
    query = path + json.dumps(params or {}, sort_keys=True)
    key = "bdl:" + hashlib.sha256(query.encode()).hexdigest()

    async def stored():
        return await asyncio.to_thread(snapshots.read, key, timedelta(hours=1))

    if (found := await stored()) is not None:
        return found
    async with _pacer.lock:
        if (found := await stored()) is not None:
            return found
        await _pacer.wait()
        try:
            async with provider_client(timeout=18) as client:
                response = await client.get(
                    f"{API}/{path}",
                    params=params,
                    headers={"Authorization": settings.BALLDONTLIE_API_KEY},
                )
            _pacer.mark()
            response.raise_for_status()
            data = response.json()
        except (httpx.HTTPError, ValueError) as exc:
            raise HTTPException(
                503,
                "NBA data is refreshing or temporarily unavailable. Please try again in a minute.",
            ) from exc
        await asyncio.to_thread(snapshots.write, {key: data})
        return data


def is_final(game: dict) -> bool:
    return game.get("status_state") == "final" or game.get("status") == "Final"


def display_status(game: dict) -> str | None:
    names = {"final": "Final", "scheduled": "Scheduled"}
    return names.get(game.get("status_state"), game.get("status"))


def to_event(game: dict) -> dict:
    # Unplayed games arrive with zero scores, which must not read as results.
    has_score = is_final(game) or game.get("status_state") in {"live", "in_progress"}
    start = game.get("datetime")
    return match(
        f"nba-{game['id']}",
        game["home_team"]["full_name"],
        game["visitor_team"]["full_name"],
        "Basketball",
        start,
        league="NBA",
        source=SOURCE,
        date_text=None if start else game.get("date"),
        home_score=game.get("home_team_score") if has_score else None,
        away_score=game.get("visitor_team_score") if has_score else None,
        completed=is_final(game),
        status=display_status(game),
        season=game.get("season"),
        url="https://www.nba.com/games",
        description="Fixtures and results supplied by BALLDONTLIE. Check the official game listing for final tip-off details.",
    )


async def events() -> list[dict]:
    today = utc_now().date()
    data = await request(
        "games",
        {
            "start_date": str(today - timedelta(days=2)),
            "end_date": str(today + timedelta(days=40)),
            "per_page": 100,
        },
    )
    return [to_event(game) for game in data.get("data", [])]


async def event_detail(game_id: str) -> dict | None:
    if not game_id.isdigit():
        return None
    data = await request(f"games/{game_id}")
    return to_event(data["data"]) if data.get("data") else None


def derive_records(games: list[dict]) -> list[dict]:
    """Count wins and losses, ordered by conference and then win percentage."""
    records = {}
    for game in games:
        if game.get("postseason"):
            continue
        sides = [
            (game["home_team"], game.get("home_team_score")),
            (game["visitor_team"], game.get("visitor_team_score")),
        ]
        for team, _ in sides:
            records.setdefault(
                team["id"],
                {
                    "team": team["full_name"],
                    "conference": team.get("conference"),
                    "division": team.get("division"),
                    "played": 0,
                    "wins": 0,
                    "losses": 0,
                },
            )
        scores = [score for _, score in sides]
        if not is_final(game) or None in scores or scores[0] == scores[1]:
            continue
        for team, score in sides:
            record = records[team["id"]]
            record["played"] += 1
            record["wins" if score == max(scores) else "losses"] += 1
    return sorted(
        records.values(),
        key=lambda r: (
            r["conference"] or "",
            -r["wins"] / max(1, r["played"]),
            r["team"],
        ),
    )


def records_key(season: int) -> str:
    return f"nba-records:{season}"


async def download_season(season: int) -> list[dict]:
    """Every regular-season game. Raises rather than return a partial season."""
    games = {}
    params = {"seasons[]": season, "postseason": "false", "per_page": 100}
    for _ in range(MAX_PAGES):
        page = await request("games", params)
        games.update({game["id"]: game for game in page.get("data", [])})
        cursor = page.get("meta", {}).get("next_cursor")
        if cursor is None:
            return list(games.values())
        params = {**params, "cursor": cursor}
    raise ValueError("Incomplete season")


async def refresh_records(season: int) -> None:
    try:
        games = await download_season(season)
        records = {
            "season": season,
            "records": derive_records(games),
            "completed_games": sum(is_final(game) for game in games),
            "retrieved_at": timestamp(),
            "complete": True,
        }
        await asyncio.to_thread(snapshots.write, {records_key(season): records})
        _failed_at.pop(season, None)
    except Exception:
        # Runs in the background, so nothing else would report this failure.
        logger.exception("Could not refresh NBA records for %s", season)
        _failed_at[season] = time.monotonic()
    finally:
        _refreshes.pop(season, None)


def start_refresh(season: int) -> None:
    """Begin one background download, unless one is running or just failed."""
    failed_at = _failed_at.get(season)
    cooling_down = (
        failed_at is not None and time.monotonic() - failed_at <= RETRY_AFTER_SECONDS
    )
    if season not in _refreshes and not cooling_down:
        _refreshes[season] = asyncio.create_task(refresh_records(season))


async def standings() -> dict:
    today = utc_now()
    season = today.year if today.month >= 10 else today.year - 1
    label = f"{season}/{str(season + 1)[-2:]}"
    data, age = await asyncio.to_thread(snapshots.read_with_age, records_key(season))
    stale = age is None or age >= timedelta(days=1)
    if stale:
        start_refresh(season)
    if not data:
        return {
            "sport": "nba",
            "source": SOURCE,
            "season": label,
            "tables": [],
            "pending": True,
            "coverage": "Preparing the full regular-season records. The free provider allows five requests per minute; the first refresh can take a few minutes.",
        }
    rows = [
        {
            "Team": r["team"],
            "Conference": r["conference"],
            "Division": r["division"],
            "Played": r["played"],
            "Win": r["wins"],
            "Loss": r["losses"],
            "PCT": round(r["wins"] / r["played"], 3) if r["played"] else None,
        }
        for r in data["records"]
    ]
    table = standings_table(
        "nba",
        SOURCE,
        "NBA team records",
        COLUMNS,
        rows,
        season=label,
        coverage=f"Team records calculated from {data['completed_games']} completed regular-season games. Conference ordering uses win percentage; official tiebreak rankings are not included.",
    )
    return {**table, "stale": stale, "updated_at": data["retrieved_at"]}
