"""Sign-up, sign-in, profiles and the account export."""

from datetime import UTC, datetime

from tests.conftest import sign_up


def test_auth_and_validation_fail_closed(client):
    assert client.get("/api/v1/workouts").status_code == 401
    assert (
        client.post(
            "/api/v1/auth/register",
            json={"username": "x", "email": "bad", "password": "short"},
        ).status_code
        == 422
    )
    assert client.get("/api/v1/places?lat=nan&lon=0").status_code == 422
    assert client.get("/api/v1/places?lat=91&lon=0").status_code == 422
    assert client.get(
        "/api/v1/workouts?limit=-1", headers={"Authorization": "Bearer invalid"}
    ).status_code in [401, 422]


def test_documented_oauth_form_works(client):
    sign_up(client, "swagger-member")
    token = client.post(
        "/api/v1/auth/token",
        data={"username": "swagger-member", "password": "A-valid-password-123"},
    )
    assert token.status_code == 200
    assert (
        client.get(
            "/api/v1/users/me",
            headers={"Authorization": "Bearer " + token.json()["access_token"]},
        ).status_code
        == 200
    )
    schema = client.get("/openapi.json").json()
    assert (
        schema["components"]["securitySchemes"]["OAuth2PasswordBearer"]["flows"][
            "password"
        ]["tokenUrl"]
        == "/api/v1/auth/token"
    )


def test_account_workout_ownership_and_timezone(client):
    first = sign_up(client, "runner-one")
    second = sign_up(client, "runner-two")
    response = client.post(
        "/api/v1/workouts",
        headers=first,
        json={
            "sport": "running",
            "started_at": "2026-01-15T07:30:00+02:00",
            "duration_sec": 1800,
            "distance_m": 5000,
        },
    )
    assert response.status_code == 200, response.text
    item = response.json()
    assert datetime.fromisoformat(
        item["started_at"].replace("Z", "+00:00")
    ) == datetime(2026, 1, 15, 5, 30, tzinfo=UTC)
    assert (
        client.get("/api/v1/workouts", headers=first).json()["workouts"][0]["id"]
        == item["id"]
    )
    assert client.get("/api/v1/workouts", headers=second).json()["workouts"] == []
    assert (
        client.get(f'/api/v1/workouts/{item["id"]}', headers=second).status_code == 404
    )
    assert (
        client.delete(f'/api/v1/workouts/{item["id"]}', headers=second).status_code
        == 404
    )
    assert (
        client.post(
            "/api/v1/workouts",
            headers=first,
            json={"sport": "running", "duration_sec": 0},
        ).status_code
        == 422
    )
    assert (
        client.put(
            "/api/v1/users/me", headers=first, json={"full_name": "runner-two"}
        ).status_code
        == 409
    )
    assert (
        client.put(
            "/api/v1/users/me", headers=first, json={"full_name": "  "}
        ).status_code
        == 422
    )
    assert (
        client.delete(f'/api/v1/workouts/{item["id"]}', headers=first).status_code
        == 200
    )
    assert client.get("/api/v1/workouts", headers=first).json()["workouts"] == []


def test_workout_edit_and_export_do_not_expose_other_accounts(client):
    owner = sign_up(client, "editor-owner")
    other = sign_up(client, "editor-other")
    created = client.post(
        "/api/v1/workouts",
        headers=owner,
        json={
            "sport": "cycling",
            "started_at": "2026-01-15T12:15:43Z",
            "duration_sec": 1801,
            "distance_m": 5000.125,
            "notes": "Original",
        },
    ).json()
    path = f'/api/v1/workouts/{created["id"]}'
    payload = {
        "sport": "cycling",
        "duration_sec": 1801,
        "distance_m": 5000.125,
        "started_at": created["started_at"],
        "notes": "Updated note",
    }
    assert client.put(path, headers=other, json=payload).status_code == 404
    result = client.put(path, headers=owner, json=payload)
    assert result.status_code == 200 and result.json()["distance_m"] == 5000.125
    assert ":43" in result.json()["started_at"]
    export = client.get("/api/v1/users/me/export", headers=owner).json()
    assert (
        len(export["workouts"]) == 1
        and export["workouts"][0]["notes"] == "Updated note"
    )
    assert "hashed_password" not in str(export) and "password" not in export["profile"]
    assert client.get("/api/v1/users/me/export", headers=other).json()["workouts"] == []
