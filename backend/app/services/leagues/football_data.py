"""Premier League fixtures and table from football-data.org. Needs a free key."""

import httpx
from fastapi import HTTPException

from app.core.cache import cache
from app.core.config import settings
from app.services.leagues.common import match, standings_table
from app.services.pacing import RequestPacer
from app.services.provider_http import USER_AGENT, provider_client

SOURCE = "football-data.org"
COVERAGE = "Full season fixtures and complete table. Scores delayed."
API = "https://api.football-data.org/v4"
COLUMNS = ["Rank", "Team", "Played", "Win", "Draw", "Loss", "GD", "Points"]
MAX_WAIT_SECONDS = 12
STATUS = {
    "TIMED": "Scheduled",
    "SCHEDULED": "Date scheduled",
    "FINISHED": "Full time",
    "IN_PLAY": "In progress",
    "PAUSED": "Half time",
}

# The free plan allows ten requests a minute.
_pacer = RequestPacer(6.2)


async def request(path: str) -> dict:
    if not settings.FOOTBALL_DATA_API_KEY:
        raise HTTPException(
            503, "Full football coverage needs a football-data.org key on the server."
        )
    key = f"football-data:{path}"
    if (found := await cache.get(key)) is not None:
        return found
    async with _pacer.lock:
        if (found := await cache.get(key)) is not None:
            return found
        if _pacer.wait_seconds > MAX_WAIT_SECONDS:
            raise HTTPException(
                503, "Football data is refreshing. Try again in a minute."
            )
        await _pacer.wait()
        try:
            async with provider_client(
                timeout=18,
                headers={
                    "User-Agent": USER_AGENT,
                    "X-Auth-Token": settings.FOOTBALL_DATA_API_KEY,
                },
            ) as client:
                response = await client.get(f"{API}/{path}")
            _pacer.mark()
            if response.headers.get("x-requests-available-minute") == "0":
                reset = int(response.headers.get("x-requestcounter-reset", "60"))
                _pacer.mark(min(60, reset))
            response.raise_for_status()
            data = response.json()
        except (httpx.HTTPError, ValueError) as exc:
            raise HTTPException(
                503,
                "The football data source is temporarily unavailable. Please retry shortly.",
            ) from exc
        await cache.set(key, data, 900)
        return data


def to_event(row: dict) -> dict:
    home, away = row["homeTeam"], row["awayTeam"]
    score = (row.get("score") or {}).get("fullTime") or {}
    status = row.get("status")
    return match(
        f"fd-{row['id']}",
        home["name"],
        away["name"],
        "Football",
        row.get("utcDate"),
        league=row.get("competition", {}).get("name", "Premier League"),
        source=SOURCE,
        home_badge=home.get("crest"),
        away_badge=away.get("crest"),
        home_score=score.get("home"),
        away_score=score.get("away"),
        completed=status == "FINISHED",
        status=STATUS.get(status, status),
        venue=row.get("venue"),
        url="https://www.premierleague.com/en/matches",
        description="Scores from football-data.org are delayed on the free plan.",
    )


async def events() -> list[dict]:
    data = await request("competitions/PL/matches")
    return [to_event(row) for row in data.get("matches", [])]


async def event_detail(match_id: str) -> dict | None:
    return (
        to_event(await request(f"matches/{match_id}")) if match_id.isdigit() else None
    )


async def standings() -> dict:
    data = await request("competitions/PL/standings")
    table = next(
        (
            group.get("table", [])
            for group in data.get("standings", [])
            if group.get("type") == "TOTAL"
        ),
        [],
    )
    rows = [
        {
            "Rank": row["position"],
            "Team": row["team"]["name"],
            "Played": row["playedGames"],
            "Win": row["won"],
            "Draw": row["draw"],
            "Loss": row["lost"],
            "GD": row["goalDifference"],
            "Points": row["points"],
        }
        for row in table
    ]
    return standings_table(
        "epl",
        SOURCE,
        "Premier League",
        COLUMNS,
        rows,
        season=str(data.get("season", {}).get("startDate", ""))[:4],
        coverage="Complete league table. Free-plan scores are delayed.",
    )
