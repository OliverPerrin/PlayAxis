"""Bundesliga fixtures and table from OpenLigaDB. No key needed."""

from app.core.time import utc_now
from app.services.leagues.common import match, standings_table
from app.services.provider_http import get_json

SOURCE = "OpenLigaDB"
COVERAGE = "Season fixtures and full league table"
API = "https://api.openligadb.de"
COLUMNS = ["Rank", "Team", "Played", "Win", "Draw", "Loss", "Points"]


def to_event(row: dict) -> dict:
    home, away = row["team1"], row["team2"]
    # The highest result type is the latest score: full time over half time.
    score = max(row.get("matchResults") or [{}], key=lambda r: r.get("resultTypeID", 0))
    location = row.get("location") or {}
    finished = row.get("matchIsFinished", False)
    return match(
        f"ol-{row['matchID']}",
        home["teamName"],
        away["teamName"],
        "Football",
        row.get("matchDateTimeUTC"),
        source=SOURCE,
        league="Bundesliga",
        home_badge=home.get("teamIconUrl"),
        away_badge=away.get("teamIconUrl"),
        home_score=score.get("pointsTeam1"),
        away_score=score.get("pointsTeam2"),
        completed=finished,
        status="Full time" if finished else "Scheduled",
        venue=location.get("locationStadium"),
        city=location.get("locationCity"),
        url="https://www.bundesliga.com/en/bundesliga/matchday",
    )


async def current_season():
    matches = await get_json(f"{API}/getmatchdata/bl1")
    return matches[0].get("leagueSeason") if matches else utc_now().year


async def events() -> list[dict]:
    season = await current_season()
    rows = await get_json(f"{API}/getmatchdata/bl1/{season}", ttl=900)
    return [to_event(row) for row in rows]


async def event_detail(match_id: str) -> dict | None:
    if not match_id.isdigit():
        return None
    row = await get_json(f"{API}/getmatchdata/{match_id}")
    return to_event(row) if isinstance(row, dict) and row.get("team1") else None


async def standings() -> dict:
    season = await current_season()
    table = await get_json(f"{API}/getbltable/bl1/{season}", ttl=900)
    rows = [
        {
            "Rank": rank,
            "Team": row["teamName"],
            "Played": row["matches"],
            "Win": row["won"],
            "Draw": row["draw"],
            "Loss": row["lost"],
            "Points": row["points"],
        }
        for rank, row in enumerate(table, start=1)
    ]
    return standings_table(
        "bundesliga",
        SOURCE,
        "Bundesliga",
        COLUMNS,
        rows,
        season=season,
        coverage=COVERAGE,
    )
