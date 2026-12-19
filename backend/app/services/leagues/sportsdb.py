"""Team directory and limited league samples from TheSportsDB.

The public key returns only a few rows, so leagues fall back to this source
when no fuller feed is configured, and label the result as limited.
"""

import asyncio
from datetime import datetime

from fastapi import HTTPException

from app.core.config import settings
from app.core.time import as_utc, utc_now
from app.services.leagues.common import event, standings_table
from app.services.pacing import RequestPacer
from app.services.provider_http import get_json

SOURCE = "TheSportsDB"
PUBLIC_KEY = "123"
PREMIER_LEAGUE_ID = "4328"
NBA_ID = "4387"
COLUMNS = ["Rank", "Team", "Played", "Win", "Draw", "Loss", "Points"]
FINISHED = {"match finished", "ft", "aet", "ap", "finished", "final"}

_pacer = RequestPacer(2.1)


async def request(endpoint: str, params: dict, ttl: int) -> dict:
    key = settings.THESPORTSDB_API_KEY or PUBLIC_KEY
    url = f"https://www.thesportsdb.com/api/v1/json/{key}/{endpoint}.php"
    return await get_json(url, params, ttl=ttl, pacer=_pacer)


def start_time(row: dict) -> str | None:
    """The timestamp labelled as UTC, or the separate date and time fields."""
    if row.get("strTimestamp"):
        try:
            value = row["strTimestamp"].replace("Z", "+00:00")
            return as_utc(datetime.fromisoformat(value)).isoformat()
        except ValueError:
            pass
    if row.get("dateEvent"):
        return f"{row['dateEvent']}T{row.get('strTime') or '00:00:00'}+00:00"
    return None


def to_event(row: dict) -> dict:
    return event(
        f"tsdb-{row['idEvent']}",
        row.get("strEvent") or "Sports event",
        row.get("strSport"),
        start_time(row),
        source=SOURCE,
        league=row.get("strLeague"),
        home_team=row.get("strHomeTeam"),
        away_team=row.get("strAwayTeam"),
        home_score=row.get("intHomeScore"),
        away_score=row.get("intAwayScore"),
        home_badge=row.get("strHomeTeamBadge"),
        away_badge=row.get("strAwayTeamBadge"),
        venue=row.get("strVenue"),
        city=row.get("strCity"),
        country=row.get("strCountry"),
        image=row.get("strThumb"),
        description=row.get("strDescriptionEN"),
        status=row.get("strStatus"),
        completed=(row.get("strStatus") or "").casefold() in FINISHED,
        url=f"https://www.thesportsdb.com/event/{row['idEvent']}",
    )


async def league_events(league_id: str) -> list[dict]:
    responses = await asyncio.gather(
        request("eventsnextleague", {"id": league_id}, ttl=900),
        request("eventspastleague", {"id": league_id}, ttl=900),
    )
    return [to_event(row) for data in responses for row in data.get("events") or []]


async def event_detail(event_id: str) -> dict | None:
    if not event_id.isdigit():
        return None
    data = await request("lookupevent", {"id": event_id}, ttl=300)
    return to_event(data["events"][0]) if data.get("events") else None


async def search_teams(query: str) -> list[dict]:
    data = await request("searchteams", {"t": query}, ttl=3600)
    return data.get("teams") or []


async def find_team(team_id: int) -> dict:
    data = await request("lookupteam", {"id": team_id}, ttl=86400)
    if not data.get("teams"):
        raise HTTPException(404, "Team not found")
    return data["teams"][0]


async def team_events(team_id: int) -> list[dict]:
    data = await request("eventsnext", {"id": team_id}, ttl=900)
    return [to_event(row) for row in data.get("events") or []]


async def premier_league_standings(coverage: str) -> dict:
    today = utc_now()
    first_year = today.year if today.month >= 7 else today.year - 1
    season = f"{first_year}-{first_year + 1}"
    data = await request("lookuptable", {"l": PREMIER_LEAGUE_ID, "s": season}, ttl=1800)
    rows = [
        {
            "Rank": row.get("intRank"),
            "Team": row.get("strTeam"),
            "Played": row.get("intPlayed"),
            "Win": row.get("intWin"),
            "Draw": row.get("intDraw"),
            "Loss": row.get("intLoss"),
            "Points": row.get("intPoints"),
        }
        for row in data.get("table") or []
    ]
    return standings_table(
        "epl",
        SOURCE,
        "Premier League",
        COLUMNS,
        rows,
        season=season,
        coverage=coverage,
        limited=True,
    )
