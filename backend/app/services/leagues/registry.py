"""Which adapter serves each league, and lookups that work across all of them."""

from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from functools import partial

from fastapi import HTTPException

from app.core.cache import cache
from app.core.config import settings
from app.core.time import timestamp
from app.services.leagues import (
    bundesliga,
    football_data,
    formula1,
    mlb,
    nba,
    nfl,
    nhl,
    sportsdb,
)
from app.services.leagues.common import split_events

SNAPSHOT_SECONDS = 120


@dataclass(frozen=True)
class League:
    key: str
    name: str
    sport: str
    source: str
    coverage: str
    events: Callable[[], Awaitable[list[dict]]]
    standings: Callable[[], Awaitable[dict]]
    limited: bool = False

    def summary(self) -> dict:
        return {
            "key": self.key,
            "name": self.name,
            "sport": self.sport,
            "source": self.source,
            "coverage": self.coverage,
        }


def from_adapter(key: str, name: str, sport: str, adapter) -> League:
    return League(
        key,
        name,
        sport,
        source=adapter.SOURCE,
        coverage=adapter.COVERAGE,
        events=adapter.events,
        standings=adapter.standings,
    )


def premier_league() -> League:
    if settings.FOOTBALL_DATA_API_KEY:
        return from_adapter("epl", "Premier League", "Football", football_data)
    coverage = (
        "Free sample: one upcoming and one recent fixture; up to five standings rows"
    )
    return League(
        "epl",
        "Premier League",
        "Football",
        source=sportsdb.SOURCE,
        coverage=coverage,
        events=partial(sportsdb.league_events, sportsdb.PREMIER_LEAGUE_ID),
        standings=partial(sportsdb.premier_league_standings, coverage),
        limited=True,
    )


async def no_nba_standings() -> dict:
    return {
        "sport": "nba",
        "source": sportsdb.SOURCE,
        "tables": [],
        "coverage": "This provider does not include reliable standings for this league on its free tier. Choose Bundesliga, Formula 1, MLB or NHL.",
        "limited": True,
        "updated_at": timestamp(),
    }


def national_basketball_association() -> League:
    if settings.BALLDONTLIE_API_KEY:
        return from_adapter("nba", "NBA", "Basketball", nba)
    return League(
        "nba",
        "NBA",
        "Basketball",
        source=sportsdb.SOURCE,
        coverage="Free fixture sample",
        events=partial(sportsdb.league_events, sportsdb.NBA_ID),
        standings=no_nba_standings,
        limited=True,
    )


LEAGUES = {
    league.key: league
    for league in (
        from_adapter("bundesliga", "Bundesliga", "Football", bundesliga),
        from_adapter("f1", "Formula 1", "Motorsport", formula1),
        from_adapter("mlb", "MLB", "Baseball", mlb),
        from_adapter("nhl", "NHL", "Ice hockey", nhl),
        premier_league(),
        national_basketball_association(),
        from_adapter("nfl", "NFL", "American football", nfl),
    )
}
ALIASES = {
    "soccer": "epl",
    "football": "epl",
    "basketball": "nba",
    "ice_hockey": "nhl",
    "baseball": "mlb",
    "formula1": "f1",
}

# Event ids carry their provider as a prefix, so a saved link still resolves
# after the fixture has left the current feeds.
DETAIL_BY_PREFIX = {
    "ol": bundesliga.event_detail,
    "f1": formula1.event_detail,
    "mlb": mlb.event_detail,
    "nhl": nhl.event_detail,
    "nba": nba.event_detail,
    "nflv": nfl.event_detail,
    "fd": football_data.event_detail,
    "tsdb": sportsdb.event_detail,
}


def find_league(key: str) -> League:
    league = LEAGUES.get(ALIASES.get(key, key))
    if league is None:
        raise HTTPException(
            404, "This league is not available. Choose a league from the list."
        )
    return league


def snapshot_key(league: League) -> str:
    return f"sports-snapshot:{league.key}"


async def league_events(key: str) -> dict:
    """Upcoming and recent events for one league.

    A whole season is cached as one snapshot, so large schedules cannot push
    provider responses out of the shared cache.
    """
    league = find_league(key)
    if (found := await cache.get(snapshot_key(league))) is not None:
        return found
    upcoming, recent = split_events(await league.events())
    snapshot = {
        "sport": league.key,
        "league": league.name,
        "source": league.source,
        "coverage": league.coverage,
        "limited": league.limited,
        "upcoming": upcoming,
        "recent": recent,
        "updated_at": timestamp(),
    }
    await cache.set(snapshot_key(league), snapshot, SNAPSHOT_SECONDS)
    return snapshot


async def league_standings(key: str) -> dict:
    return await find_league(key).standings()


async def event_detail(event_id: str) -> dict:
    """Find an event in the current snapshots, or ask the provider it came from."""
    for league in LEAGUES.values():
        snapshot = await cache.get(snapshot_key(league))
        if snapshot:
            for event in snapshot["upcoming"] + snapshot["recent"]:
                if event["id"] == event_id:
                    return event
    prefix, _, provider_id = event_id.partition("-")
    lookup = DETAIL_BY_PREFIX.get(prefix)
    event = await lookup(provider_id) if lookup else None
    if event is None:
        raise HTTPException(
            404, "This event could not be found. Browse the current events instead."
        )
    return event
