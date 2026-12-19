"""NHL schedule and standings from the league's public endpoints. No key needed."""

from app.services.leagues.common import match, standings_table
from app.services.provider_http import get_json

SOURCE = "NHL"
COVERAGE = "Weekly fixtures and full standings"
API = "https://api-web.nhle.com/v1"
COLUMNS = ["Rank", "Team", "Division", "Played", "Win", "Loss", "OT", "Points"]
STATUS = {
    "FUT": "Scheduled",
    "PRE": "Pre-game",
    "LIVE": "Live",
    "CRIT": "Live",
    "FINAL": "Full time",
    "OFF": "Full time",
}


def team_name(team: dict) -> str:
    place = team.get("placeName", {}).get("default", team.get("abbrev", ""))
    nickname = team.get("commonName", {}).get("default", "")
    return f"{place} {nickname}".strip()


def to_event(row: dict) -> dict:
    home, away = row["homeTeam"], row["awayTeam"]
    state = row.get("gameState")
    return match(
        f"nhl-{row['id']}",
        team_name(home),
        team_name(away),
        "Ice hockey",
        row["startTimeUTC"],
        source=SOURCE,
        league="NHL",
        home_score=home.get("score"),
        away_score=away.get("score"),
        home_badge=home.get("logo"),
        away_badge=away.get("logo"),
        venue=row.get("venue", {}).get("default"),
        status=STATUS.get(state, state),
        completed=state in {"FINAL", "OFF"},
        url=f"https://www.nhl.com/gamecenter/{row['id']}",
    )


async def events() -> list[dict]:
    data = await get_json(f"{API}/schedule/now")
    return [
        to_event(game)
        for day in data.get("gameWeek", [])
        for game in day.get("games", [])
    ]


async def event_detail(game_id: str) -> dict | None:
    if not game_id.isdigit():
        return None
    game = await get_json(f"{API}/gamecenter/{game_id}/landing")
    return to_event(game) if game.get("id") else None


async def standings() -> dict:
    data = await get_json(f"{API}/standings/now", ttl=900)
    table = data.get("standings") or []
    rows = [
        {
            "Rank": row["leagueSequence"],
            "Team": row["teamName"]["default"],
            "Division": row["divisionName"],
            "Played": row["gamesPlayed"],
            "Win": row["wins"],
            "Loss": row["losses"],
            "OT": row["otLosses"],
            "Points": row["points"],
        }
        for row in table
    ]
    return standings_table(
        "nhl",
        SOURCE,
        "NHL",
        COLUMNS,
        rows,
        season=table[0].get("seasonId") if table else None,
        coverage=COVERAGE,
    )
