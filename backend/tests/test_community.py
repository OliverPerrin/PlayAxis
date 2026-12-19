"""Posts, clubs, sessions and who may change them."""

from datetime import UTC, datetime, timedelta

from app.db.session import SessionLocal
from app.models import SessionEvent, User
from tests.conftest import sign_up


def test_community_persistence_and_owner_delete(client):
    first = sign_up(client, "community-one")
    second = sign_up(client, "community-two")
    post = client.post(
        "/api/v1/community",
        headers=first,
        json={"content": "A good morning run.", "sport": "running"},
    )
    assert post.status_code == 201
    id = post.json()["id"]
    assert (
        client.post(f"/api/v1/community/{id}/like", headers=second).json()["liked"]
        is True
    )
    assert (
        client.post(
            f"/api/v1/community/{id}/comments",
            headers=second,
            json={"content": "Nice work!"},
        ).status_code
        == 201
    )
    feed = client.get("/api/v1/community", headers=second).json()["posts"][0]
    assert feed["likes"] == 1 and feed["liked"] and len(feed["comments"]) == 1
    assert feed["created_at"].endswith(("Z", "+00:00"))
    assert client.delete(f"/api/v1/community/{id}", headers=second).status_code == 404
    assert client.delete(f"/api/v1/community/{id}", headers=first).status_code == 200
    assert client.get("/api/v1/community").json()["posts"] == []


def test_community_pagination_keeps_older_posts_reachable(client):
    headers = sign_up(client, "pagination-member")
    ids = []
    for index in range(4):
        ids.append(
            client.post(
                "/api/v1/community",
                headers=headers,
                json={"content": f"Activity {index}"},
            ).json()["id"]
        )
    first = client.get("/api/v1/community?limit=2&skip=0").json()
    second = client.get("/api/v1/community?limit=2&skip=2").json()
    assert first["has_more"] is True
    assert second["has_more"] is False
    assert [p["id"] for p in first["posts"] + second["posts"]] == list(reversed(ids))
    for id in ids:
        assert (
            client.delete(f"/api/v1/community/{id}", headers=headers).status_code == 200
        )


def test_groups_sessions_rsvp_and_owner_boundaries(client):
    owner = sign_up(client, "club-owner")
    member = sign_up(client, "club-member")
    outsider = sign_up(client, "club-outsider")
    club = client.post(
        "/api/v1/clubs",
        headers=owner,
        json={
            "name": "Morning Runners",
            "sport": "running",
            "city": "London",
            "description": "Friendly morning running sessions.",
        },
    ).json()
    assert club["members"] == 1 and club["joined"]
    id = club["id"]
    assert "member_names" not in client.get(f"/api/v1/clubs/{id}").json()
    payload = {
        "title": "A morning run",
        "sport": "running",
        "description": "An easy 5 km run for the group.",
        "city": "London",
        "venue": "Park entrance",
        "starts_at": (datetime.now(UTC) + timedelta(days=2)).isoformat(),
        "club_id": id,
        "latitude": 51.5,
        "longitude": -0.1,
    }
    assert (
        client.post("/api/v1/sessions", headers=outsider, json=payload).status_code
        == 403
    )
    assert (
        client.post(
            "/api/v1/sessions", headers=owner, json={**payload, "club_id": 0}
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/v1/sessions", headers=owner, json={**payload, "title": "   "}
        ).status_code
        == 422
    )
    joined = client.post(f"/api/v1/clubs/{id}/membership", headers=member).json()
    assert joined["joined"] and joined["members"] == 2
    event = client.post("/api/v1/sessions", headers=owner, json=payload)
    assert event.status_code == 201
    session_id = event.json()["session_id"]
    assert client.get(f"/api/v1/events/local-{session_id}").status_code == 200
    assert (
        client.post(f"/api/v1/sessions/{session_id}/rsvp", headers=member).json()[
            "attendees"
        ]
        == 2
    )
    assert (
        client.post(f"/api/v1/sessions/{session_id}/rsvp", headers=member).json()[
            "attendees"
        ]
        == 1
    )
    assert (
        client.delete(f"/api/v1/sessions/{session_id}", headers=outsider).status_code
        == 404
    )
    assert client.delete(f"/api/v1/clubs/{id}", headers=outsider).status_code == 404
    assert client.delete(f"/api/v1/clubs/{id}", headers=owner).status_code == 200
    assert client.get(f"/api/v1/sessions/{session_id}").json()["club_id"] is None
    assert (
        client.delete(f"/api/v1/sessions/{session_id}", headers=owner).status_code
        == 200
    )


def test_session_dates_and_all_sport_filter_before_result_limit(client):
    sign_up(client, "date-host")
    with SessionLocal() as db:
        owner = db.query(User).filter_by(email="date-host@example.com").one()
        first = datetime(2029, 7, 1, 12, tzinfo=UTC)
        for i in range(201):
            db.add(
                SessionEvent(
                    host_id=owner.id,
                    title=f"Early session {i}",
                    sport="running",
                    description="",
                    city="Dateville",
                    venue="Park",
                    starts_at=first + timedelta(minutes=i),
                )
            )
        for sport in ["running", "gaming"]:
            db.add(
                SessionEvent(
                    host_id=owner.id,
                    title=f"Later {sport}",
                    sport=sport,
                    description="",
                    city="Dateville",
                    venue="Club",
                    starts_at=datetime(2029, 7, 3, 12, tzinfo=UTC),
                )
            )
        db.commit()
    result = client.get(
        "/api/v1/sessions?city=Dateville&sport=sports&date_from=2029-07-03&date_to=2029-07-03&tz=Europe/London"
    )
    assert result.status_code == 200, result.text
    assert [e["name"] for e in result.json()["events"]] == ["Later running"]
