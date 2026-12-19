"""Workouts, goals and reference performances."""

from datetime import UTC, datetime

from tests.conftest import sign_up


def test_goals_are_private_and_measure_real_workouts(client):
    owner = sign_up(client, "goals-owner")
    other = sign_up(client, "goals-other")
    start = datetime.now(UTC).isoformat()
    workout = client.post(
        "/api/v1/workouts",
        headers=owner,
        json={
            "sport": "running",
            "started_at": start,
            "duration_sec": 1801,
            "distance_m": 5000,
        },
    )
    assert workout.status_code == 200
    goal = client.post(
        "/api/v1/goals",
        headers=owner,
        json={
            "title": "Run 10 km",
            "sport": "running",
            "metric": "distance_m",
            "target": 10000,
            "period": "monthly",
        },
    )
    assert goal.status_code == 201
    id = goal.json()["id"]
    rows = client.get("/api/v1/goals?tz=UTC", headers=owner).json()["goals"]
    assert rows[0]["progress"] == 5000 and rows[0]["percent"] == 50
    assert client.get("/api/v1/goals", headers=other).json()["goals"] == []
    assert client.delete(f"/api/v1/goals/{id}", headers=other).status_code == 404
    assert client.get("/api/v1/goals?tz=../UTC", headers=owner).status_code == 422
    assert client.get("/api/v1/goals?tz=", headers=owner).status_code == 422
    assert client.delete(f"/api/v1/goals/{id}", headers=owner).status_code == 200


def test_gaming_and_chess_practice_can_be_logged_without_distance(client):
    headers = sign_up(client, "gaming-member")
    for sport in ["gaming", "chess"]:
        result = client.post(
            "/api/v1/workouts",
            headers=headers,
            json={"sport": sport, "duration_sec": 1800},
        )
        assert result.status_code == 200, result.text
        assert result.json()["sport"] == sport and not result.json().get("distance_m")


def test_multisport_benchmarks_are_sourced_and_not_percentiles(client):
    cycling = client.get("/api/v1/athletes/cycling").json()["athletes"][0]
    assert cycling["distance_m"] == 56792 and cycling["date"] == "2022-10-08"
    result = client.post(
        "/api/v1/athletes/compare",
        json={
            "sport": "cycling",
            "athlete_id": cycling["id"],
            "user_metrics": {"distance_m": 30000},
        },
    )
    assert result.status_code == 200
    metric = result.json()["metrics"][0]
    assert metric["delta"] == 30000 - 56792 and metric["percentile"] is None
    swimming = client.get("/api/v1/athletes/swimming").json()["athletes"][0]
    assert swimming["time_sec"] == 220.07 and swimming["distance_m"] == 400
