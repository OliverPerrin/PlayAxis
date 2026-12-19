"""MLB schedule and standings from the league's public endpoints. No key needed."""

from datetime import timedelta

from app.core.time import utc_now
from app.services.leagues.common import match, standings_table
from app.services.provider_http import get_json

SOURCE = "MLB"
COVERAGE = "Weekly fixtures and division standings"
API = "https://statsapi.mlb.com/api/v1"
HYDRATE = "venue(location),linescore"
COLUMNS = ["Rank", "Team", "Division", "Win", "Loss", "PCT", "GB"]


def to_event(row: dict) -> dict:
    home, away = row["teams"]["home"], row["teams"]["away"]
    venue = row.get("venue", {})
    location = venue.get("location", {})
    coordinates = location.get("defaultCoordinates", {})
    return match(
        f"mlb-{row['gamePk']}",
        home["team"]["name"],
        away["team"]["name"],
        "Baseball",
        row.get("gameDate"),
        source=SOURCE,
        league="MLB",
        home_score=home.get("score"),
        away_score=away.get("score"),
        venue=venue.get("name"),
        city=location.get("city"),
        latitude=coordinates.get("latitude"),
        longitude=coordinates.get("longitude"),
        status=row["status"].get("detailedState"),
        completed=row["status"].get("abstractGameState") == "Final",
        url=f"https://www.mlb.com/gameday/{row['gamePk']}",
    )


async def schedule(params: dict) -> list[dict]:
    """A postponed game appears once per date. Keep only its latest listing."""
    data = await get_json(f"{API}/schedule", {**params, "hydrate": HYDRATE})
    games = [game for day in data.get("dates", []) for game in day.get("games", [])]
    games.sort(key=lambda game: game.get("gameDate", ""))
    return list({game["gamePk"]: game for game in games}.values())


async def events() -> list[dict]:
    today = utc_now().date()
    games = await schedule(
        {
            "sportId": 1,
            "startDate": str(today - timedelta(days=2)),
            "endDate": str(today + timedelta(days=7)),
        }
    )
    return [to_event(game) for game in games]


async def event_detail(game_id: str) -> dict | None:
    if not game_id.isdigit():
        return None
    games = await schedule({"gamePk": game_id})
    return to_event(games[-1]) if games else None


async def standings() -> dict:
    data = await get_json(
        f"{API}/standings",
        {
            "leagueId": "103,104",
            "standingsTypes": "regularSeason",
            "hydrate": "division",
        },
        ttl=900,
    )
    rows = []
    season = None
    for group in data.get("records", []):
        division, teams = group.get("division", {}), group["teamRecords"]
        season = division.get("season") or (teams or [{}])[0].get("season")
        rows.extend(
            {
                "Rank": row["divisionRank"],
                "Team": row["team"]["name"],
                "Division": division.get("name", ""),
                "Win": row["wins"],
                "Loss": row["losses"],
                "PCT": row["winningPercentage"],
                "GB": row["gamesBack"],
            }
            for row in teams
        )
    return standings_table(
        "mlb", SOURCE, "MLB", COLUMNS, rows, season=season, coverage=COVERAGE
    )
