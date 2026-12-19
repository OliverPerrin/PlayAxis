from datetime import UTC, date, datetime, time

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, get_optional_user
from app.core.activities import PHYSICAL_ACTIVITIES
from app.core.time import as_utc, parse_zone, utc_now
from app.crud.membership import membership_totals
from app.db.session import get_db
from app.models import ClubMember, SessionAttendee, SessionEvent, User
from app.schemas.session import SessionIn

router = APIRouter()


def describe_sessions(
    db: Session, sessions: list[SessionEvent], user: User | None
) -> list[dict]:
    """Shape sessions like provider events, so the client can list them together."""
    if not sessions:
        return []
    totals = membership_totals(
        db, SessionAttendee.session_id, [s.id for s in sessions], user
    )
    host_ids = {s.host_id for s in sessions}
    hosts = dict(db.query(User.id, User.full_name).filter(User.id.in_(host_ids)).all())
    described = []
    for session in sessions:
        attendees, joined = totals.get(session.id, (0, False))
        described.append(
            {
                "id": f"local-{session.id}",
                "session_id": session.id,
                "name": session.title,
                "title": session.title,
                "sport": session.sport,
                "description": session.description,
                "city": session.city,
                "venue": session.venue,
                "start": as_utc(session.starts_at).isoformat(),
                "latitude": session.latitude,
                "longitude": session.longitude,
                "source": "PlayAxis community",
                "host": hosts.get(session.host_id, "Member"),
                "club_id": session.club_id,
                "attendees": attendees,
                "joined": joined,
                "owned": bool(user and session.host_id == user.id),
                "url": None,
            }
        )
    return described


def find_session(session_id: int, db: Session = Depends(get_db)) -> SessionEvent:
    session = db.get(SessionEvent, session_id)
    if session is None:
        raise HTTPException(404, "Session not found")
    return session


@router.get("")
def list_sessions(
    city: str = Query("", max_length=100),
    sport: str = Query("", max_length=40),
    joined: bool = False,
    date_from: date | None = None,
    date_to: date | None = None,
    tz: str = Query("UTC", max_length=80),
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
):
    if date_from and date_to and date_to < date_from:
        raise HTTPException(422, "The end date must be on or after the start date")
    if joined and not user:
        raise HTTPException(401, "Sign in to see your sessions")

    query = db.query(SessionEvent).filter(SessionEvent.starts_at >= utc_now())
    if city:
        query = query.filter(SessionEvent.city.ilike(f"%{city}%"))
    if sport == "sports":
        query = query.filter(SessionEvent.sport.in_(PHYSICAL_ACTIVITIES))
    elif sport and sport != "all":
        query = query.filter(SessionEvent.sport == sport)
    if date_from or date_to:
        zone = parse_zone(tz)
        if date_from:
            opening = datetime.combine(date_from, time.min, zone)
            query = query.filter(SessionEvent.starts_at >= opening.astimezone(UTC))
        if date_to:
            closing = datetime.combine(date_to, time.max, zone)
            query = query.filter(SessionEvent.starts_at <= closing.astimezone(UTC))
    if joined:
        query = query.join(
            SessionAttendee, SessionAttendee.session_id == SessionEvent.id
        ).filter(SessionAttendee.user_id == user.id)
    sessions = query.order_by(SessionEvent.starts_at).limit(200).all()
    return {"events": describe_sessions(db, sessions, user)}


@router.post("", status_code=201)
def create_session(
    body: SessionIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if body.club_id is not None:
        membership = db.query(ClubMember).filter_by(
            club_id=body.club_id, user_id=user.id
        )
        if membership.first() is None:
            raise HTTPException(403, "Join this club before organising a session")
    session = SessionEvent(host_id=user.id, **body.model_dump())
    db.add(session)
    db.flush()
    db.add(SessionAttendee(session_id=session.id, user_id=user.id))
    db.commit()
    return describe_sessions(db, [session], user)[0]


@router.get("/{session_id}")
def read_session(
    session: SessionEvent = Depends(find_session),
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
):
    return describe_sessions(db, [session], user)[0]


@router.post("/{session_id}/rsvp")
def toggle_rsvp(
    user: User = Depends(get_current_user),
    session: SessionEvent = Depends(find_session),
    db: Session = Depends(get_db),
):
    if as_utc(session.starts_at) < utc_now():
        raise HTTPException(409, "This session has already started")
    attendee = (
        db.query(SessionAttendee)
        .filter_by(session_id=session.id, user_id=user.id)
        .first()
    )
    if attendee is None:
        db.add(SessionAttendee(session_id=session.id, user_id=user.id))
    elif session.host_id == user.id:
        raise HTTPException(
            409,
            "The organiser stays on the attendee list. Cancel the session instead.",
        )
    else:
        db.delete(attendee)
    try:
        db.commit()
    except IntegrityError:
        # A repeated click already added this attendee.
        db.rollback()
    return describe_sessions(db, [session], user)[0]


@router.delete("/{session_id}")
def cancel_session(
    session_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    session = db.query(SessionEvent).filter_by(id=session_id, host_id=user.id).first()
    if session is None:
        raise HTTPException(404, "Session not found")
    db.query(SessionAttendee).filter_by(session_id=session_id).delete()
    db.delete(session)
    db.commit()
    return {"deleted": True}
