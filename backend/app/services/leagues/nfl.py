"""NFL schedule, results and standings from the nflverse CSV datasets."""

import asyncio
import csv
import io
from datetime import UTC, datetime
from zoneinfo import ZoneInfo

import httpx
from fastapi import HTTPException

from app.core.cache import cache
from app.services.leagues.common import match, standings_table
from app.services.provider_http import USER_AGENT, provider_client

SOURCE = "nflverse / Lee Sharpe"
COVERAGE = "Full season schedule, final scores and division tables"
RELEASES = "https://github.com/nflverse/nflverse-data/releases/download"
GAMES_CSV = f"{RELEASES}/schedules/games.csv"
TEAMS_CSV = f"{RELEASES}/teams/teams_colors_logos.csv"
STANDINGS_CSV = (
    "https://raw.githubusercontent.com/nflverse/nfldata/master/data/standings.csv"
)
COLUMNS = ["Rank", "Team", "Division", "Win", "Loss", "Tie", "PCT", "PF", "PA"]
MAX_BYTES = 8_000_000
MAX_ROWS = 30_000


async def csv_feed(url: str, ttl: int = 3600) -> list[dict]:
    async def fetch():
        try:
            async with provider_client(
                timeout=18, headers={"User-Agent": USER_AGENT}, follow_redirects=True
            ) as client:
                response = await client.get(url)
            response.raise_for_status()
            if len(response.content) > MAX_BYTES:
                raise ValueError("Response too large")
            rows = list(csv.DictReader(io.StringIO(response.text)))
            if len(rows) > MAX_ROWS:
                raise ValueError("Too many rows")
            return rows
        except (httpx.HTTPError, ValueError) as exc:
            raise HTTPException(
                503, "The NFL dataset is temporarily unavailable. Please retry shortly."
            ) from exc

    return await cache.get_or_set(f"csv:{url}", ttl, fetch)


async def with_teams(url: str) -> tuple[list[dict], dict[str, dict]]:
    """Load a dataset alongside the team directory, keyed by abbreviation."""
    rows, teams = await asyncio.gather(csv_feed(url), csv_feed(TEAMS_CSV, 86400))
    return rows, {team["team_abbr"]: team for team in teams}


def number(value) -> int | None:
    """Read a CSV number. The datasets write missing values as NA."""
    try:
        return int(float(value))
    except (ValueError, TypeError):
        return None


def latest_season(rows: list[dict]) -> int:
    return max(int(r["season"]) for r in rows if r.get("season", "").isdigit())


def kickoff(row: dict) -> str | None:
    """Kickoff in UTC. The dataset lists Eastern time, and NA until it is set."""
    try:
        local = datetime.fromisoformat(f"{row['gameday']}T{row.get('gametime')}")
    except ValueError:
        return None
    return (
        local.replace(tzinfo=ZoneInfo("America/New_York")).astimezone(UTC).isoformat()
    )


def to_event(row: dict, teams: dict[str, dict]) -> dict:
    home, away = teams.get(row["home_team"], {}), teams.get(row["away_team"], {})
    home_score, away_score = number(row.get("home_score")), number(
        row.get("away_score")
    )
    completed = home_score is not None and away_score is not None
    start = kickoff(row)
    return match(
        f"nflv-{row['game_id']}",
        home.get("team_name") or row["home_team"],
        away.get("team_name") or row["away_team"],
        "American football",
        start,
        league="NFL",
        date_text=None if start else row.get("gameday"),
        source=SOURCE,
        home_badge=home.get("team_logo_espn"),
        away_badge=away.get("team_logo_espn"),
        home_score=home_score,
        away_score=away_score,
        completed=completed,
        status="Final" if completed else "Scheduled",
        venue=row.get("stadium"),
        season=number(row.get("season")),
        week=number(row.get("week")),
        url="https://www.nfl.com/schedules/",
        description="NFL schedule and final results from nflverse. This is not a live scoring feed.",
    )


async def events() -> list[dict]:
    games, teams = await with_teams(GAMES_CSV)
    season = latest_season(games)
    return [to_event(g, teams) for g in games if number(g.get("season")) == season]


async def event_detail(game_id: str) -> dict | None:
    games, teams = await with_teams(GAMES_CSV)
    game = next((g for g in games if g["game_id"] == game_id), None)
    return to_event(game, teams) if game else None


async def standings() -> dict:
    table, teams = await with_teams(STANDINGS_CSV)
    season = latest_season(table)
    rows = [
        {
            "Rank": number(row.get("div_rank")),
            "Team": teams.get(row["team"], {}).get("team_name", row["team"]),
            "Division": row.get("division"),
            "Win": number(row.get("wins")),
            "Loss": number(row.get("losses")),
            "Tie": number(row.get("ties")),
            "PCT": row.get("pct"),
            "PF": number(row.get("scored")),
            "PA": number(row.get("allowed")),
        }
        for row in table
        if number(row.get("season")) == season
    ]
    rows.sort(key=lambda row: (row["Division"] or "", row["Rank"] or 99))
    return standings_table(
        "nfl",
        SOURCE,
        "NFL",
        COLUMNS,
        rows,
        season=season,
        coverage="Division standings with source tiebreakers. Updated periodically, not live.",
    )
