"""League adapters: scores, seasons, times and derived records."""

import time

from app.core.cache import cache
from app.services.leagues import bundesliga, mlb, nba, sportsdb


def test_scores_coordinates_and_timezone_are_preserved():
    row = {
        "idEvent": "1",
        "strEvent": "A vs B",
        "strTimestamp": "2026-09-22T16:00:00",
        "strStatus": "In Progress",
        "intHomeScore": 0,
        "intAwayScore": 0,
    }
    result = sportsdb.to_event(row)
    assert result["start"].endswith("+00:00") and result["completed"] is False
    assert result["home_score"] == 0
    game = mlb.to_event(
        {
            "gamePk": 1,
            "gameDate": "2026-09-22T16:00:00Z",
            "status": {"abstractGameState": "Final", "detailedState": "Final"},
            "teams": {
                "home": {"team": {"name": "Home"}, "score": 0},
                "away": {"team": {"name": "Away"}, "score": 1},
            },
            "venue": {
                "name": "Stadium",
                "location": {
                    "city": "City",
                    "defaultCoordinates": {"latitude": 40, "longitude": -73},
                },
            },
        }
    )
    assert game["latitude"] == 40 and game["home_score"] == 0 and game["completed"]


def test_standings_preserve_zero_and_provider_season(client, monkeypatch):
    async def fake(*args, **kwargs):
        return {
            "records": [
                {
                    "division": {"season": "2026", "name": "East"},
                    "teamRecords": [
                        {
                            "team": {"name": "Team"},
                            "divisionRank": "1",
                            "wins": 0,
                            "losses": 0,
                            "winningPercentage": ".000",
                            "gamesBack": "0",
                        }
                    ],
                }
            ]
        }

    monkeypatch.setattr(mlb, "get_json", fake)
    result = client.get("/api/v1/sports/mlb/standings").json()
    assert result["season"] == "2026"
    assert result["tables"][0]["rows"][0]["Win"] == 0


def test_rescheduled_mlb_detail_uses_latest_fixture(client, monkeypatch):
    def game(date, state):
        return {
            "gamePk": 823543,
            "gameDate": date,
            "status": {"detailedState": state, "abstractGameState": "Preview"},
            "teams": {
                "home": {"team": {"name": "Home"}},
                "away": {"team": {"name": "Away"}},
            },
            "venue": {"name": "Stadium"},
        }

    async def fake(*args, **kwargs):
        return {
            "dates": [
                {"games": [game("2026-05-23T16:00:00Z", "Postponed")]},
                {"games": [game("2026-09-22T16:00:00Z", "Scheduled")]},
            ]
        }

    monkeypatch.setattr(mlb, "get_json", fake)
    response = client.get("/api/v1/events/mlb-823543")
    assert response.status_code == 200
    assert response.json()["start"] == "2026-09-22T16:00:00Z"
    assert response.json()["status"] == "Scheduled"


def test_nba_records_use_only_final_regular_season_games():
    home = {"id": 1, "full_name": "Home", "conference": "East", "division": "Atlantic"}
    away = {"id": 2, "full_name": "Away", "conference": "West", "division": "Pacific"}
    final = {
        "id": 1,
        "season": 2025,
        "home_team": home,
        "visitor_team": away,
        "home_team_score": 100,
        "visitor_team_score": 99,
        "status_state": "final",
        "postseason": False,
    }
    future = {
        **final,
        "id": 2,
        "status_state": "scheduled",
        "home_team_score": 0,
        "visitor_team_score": 0,
    }
    rows = nba.derive_records([final, future, {**final, "id": 3, "postseason": True}])
    assert sum(r["played"] for r in rows) == 2 and sum(r["wins"] for r in rows) == 1
    normalized = nba.to_event(future)
    assert normalized["home_score"] is None and normalized["away_score"] is None


def test_large_schedules_do_not_evict_provider_cache_entries(client, monkeypatch):
    cache._store.clear()
    cache._store["provider-sentinel"] = (time.time() + 3600, {"ok": True})
    calls = []

    async def fake(url, *args, **kwargs):
        calls.append(url)
        if url.endswith("/bl1"):
            return [{"leagueSeason": 2026}]
        return [
            {
                "matchID": i,
                "team1": {"teamName": "Home"},
                "team2": {"teamName": "Away"},
                "matchDateTimeUTC": "2027-01-01T12:00:00Z",
                "matchIsFinished": False,
            }
            for i in range(1100)
        ]

    monkeypatch.setattr(bundesliga, "get_json", fake)
    assert len(client.get("/api/v1/sports/bundesliga").json()["upcoming"]) == 1100
    assert len(client.get("/api/v1/sports/bundesliga").json()["upcoming"]) == 1100
    assert len(calls) == 2
    assert "provider-sentinel" in cache._store
