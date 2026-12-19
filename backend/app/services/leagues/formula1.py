"""Formula 1 calendar and driver standings from Jolpica. No key needed."""

from app.services.leagues.common import event, standings_table
from app.services.provider_http import get_json

SOURCE = "Jolpica F1"
COVERAGE = "Season calendar and driver standings"
API = "https://api.jolpi.ca/ergast/f1"
COLUMNS = ["Rank", "Driver", "Team", "Wins", "Points"]


def to_event(race: dict) -> dict:
    circuit = race["Circuit"]
    location = circuit["Location"]
    return event(
        f"f1-{race['season']}-{race['round']}",
        race["raceName"],
        "Motorsport",
        f"{race['date']}T{race.get('time', '00:00:00Z')}",
        source=SOURCE,
        league="Formula 1",
        venue=circuit["circuitName"],
        city=location["locality"],
        country=location["country"],
        latitude=float(location["lat"]),
        longitude=float(location["long"]),
        url=race.get("url"),
        description=f"Round {race['round']} of the {race['season']} Formula 1 season.",
        status="Race weekend",
    )


async def events() -> list[dict]:
    data = await get_json(f"{API}/current.json", {"limit": 100}, ttl=3600)
    return [to_event(race) for race in data["MRData"]["RaceTable"]["Races"]]


async def event_detail(race_id: str) -> dict | None:
    season, _, round_number = race_id.partition("-")
    if not (season.isdigit() and round_number.isdigit()):
        return None
    data = await get_json(f"{API}/{season}/{round_number}.json", ttl=3600)
    races = data["MRData"]["RaceTable"]["Races"]
    return to_event(races[0]) if races else None


async def standings() -> dict:
    data = await get_json(
        f"{API}/current/driverStandings.json", {"limit": 100}, ttl=900
    )
    lists = data["MRData"]["StandingsTable"]["StandingsLists"]
    # The list stays empty until the first race of a season.
    current = lists[0] if lists else {"season": None, "DriverStandings": []}
    rows = [
        {
            "Rank": row["position"],
            "Driver": f"{row['Driver']['givenName']} {row['Driver']['familyName']}",
            "Team": ", ".join(team["name"] for team in row["Constructors"]),
            "Wins": row["wins"],
            "Points": row["points"],
        }
        for row in current["DriverStandings"]
    ]
    return standings_table(
        "f1",
        SOURCE,
        "Formula 1",
        COLUMNS,
        rows,
        season=current["season"],
        coverage=COVERAGE,
    )
