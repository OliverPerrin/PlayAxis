"""Upcoming events for one team, matched by name across providers."""

import re
import unicodedata

from fastapi import HTTPException

from app.services.leagues import sportsdb
from app.services.leagues.registry import league_events

# The team directory's league ids, for leagues with a feed of their own.
LEAGUE_BY_SPORTSDB_ID = {
    "4328": "epl",
    "4387": "nba",
    "4391": "nfl",
    "4380": "nhl",
    "4424": "mlb",
    "4331": "bundesliga",
}


def comparable_name(name: str | None) -> str:
    """Reduce "Arsenal F.C." and "Arsenal" to the same text."""
    ascii_name = unicodedata.normalize("NFKD", name or "").encode("ascii", "ignore")
    text = re.sub(r"\b(fc|afc|cf|the)\b", "", ascii_name.decode().casefold())
    return re.sub(r"\W+", "", text)


def known_names(team: dict) -> set[str]:
    alternates = (team.get("strAlternate") or "").split(",")
    return {comparable_name(n) for n in [team.get("strTeam"), *alternates] if n}


async def from_league_feed(team: dict) -> dict | None:
    """Matches from the full league schedule, or None if it has none to offer."""
    league = LEAGUE_BY_SPORTSDB_ID.get(team.get("idLeague"))
    if league is None:
        return None
    try:
        snapshot = await league_events(league)
    except HTTPException:
        return None
    names = known_names(team)
    matches = [
        event
        for event in snapshot["upcoming"]
        if comparable_name(event.get("home_team")) in names
        or comparable_name(event.get("away_team")) in names
    ]
    if not matches:
        return None
    return {
        "upcoming": matches,
        "source": snapshot["source"],
        "coverage": snapshot["coverage"],
        "limited": snapshot["limited"],
    }


async def team_schedule(team_id: int) -> dict:
    team = await sportsdb.find_team(team_id)
    schedule = await from_league_feed(team) or {
        "upcoming": await sportsdb.team_events(team_id),
        "source": sportsdb.SOURCE,
        "coverage": "Limited next-fixture sample.",
        "limited": True,
    }
    return {"team_id": team_id, "team": team, **schedule}
