from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, get_optional_user
from app.api.v1.endpoints.sessions import describe_sessions
from app.core.time import utc_now
from app.crud.membership import membership_totals
from app.db.session import get_db
from app.models import Club, ClubMember, SessionEvent, User
from app.schemas.club import ClubIn

router = APIRouter()


def describe_clubs(db: Session, clubs: list[Club], user: User | None) -> list[dict]:
    totals = membership_totals(db, ClubMember.club_id, [c.id for c in clubs], user)
    described = []
    for club in clubs:
        members, joined = totals.get(club.id, (0, False))
        described.append(
            {
                "id": club.id,
                "name": club.name,
                "sport": club.sport,
                "city": club.city,
                "description": club.description,
                "members": members,
                "joined": joined,
                "owned": bool(user and club.owner_id == user.id),
            }
        )
    return described


def find_club(club_id: int, db: Session = Depends(get_db)) -> Club:
    club = db.get(Club, club_id)
    if club is None:
        raise HTTPException(404, "Club not found")
    return club


@router.get("")
def list_clubs(
    q: str = Query("", max_length=100),
    sport: str | None = None,
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
):
    query = db.query(Club)
    if q:
        query = query.filter(or_(Club.name.ilike(f"%{q}%"), Club.city.ilike(f"%{q}%")))
    if sport:
        query = query.filter(Club.sport == sport)
    clubs = query.order_by(Club.created_at.desc()).limit(100).all()
    return {"clubs": describe_clubs(db, clubs, user)}


@router.post("", status_code=201)
def create_club(
    body: ClubIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    club = Club(owner_id=user.id, **body.model_dump())
    db.add(club)
    db.flush()
    db.add(ClubMember(club_id=club.id, user_id=user.id))
    db.commit()
    return describe_clubs(db, [club], user)[0]


@router.get("/{club_id}")
def read_club(
    club: Club = Depends(find_club),
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
):
    details = describe_clubs(db, [club], user)[0]
    if details["joined"]:
        members = (
            db.query(User.full_name)
            .join(ClubMember, ClubMember.user_id == User.id)
            .filter(ClubMember.club_id == club.id)
        )
        details["member_names"] = [name for (name,) in members]
    upcoming = (
        db.query(SessionEvent)
        .filter(SessionEvent.club_id == club.id, SessionEvent.starts_at >= utc_now())
        .order_by(SessionEvent.starts_at)
        .all()
    )
    details["sessions"] = describe_sessions(db, upcoming, user)
    return details


@router.post("/{club_id}/membership")
def toggle_membership(
    user: User = Depends(get_current_user),
    club: Club = Depends(find_club),
    db: Session = Depends(get_db),
):
    member = db.query(ClubMember).filter_by(club_id=club.id, user_id=user.id).first()
    if member is None:
        db.add(ClubMember(club_id=club.id, user_id=user.id))
    elif club.owner_id == user.id:
        raise HTTPException(
            409,
            "The organiser stays a member. Delete the club if it is no longer active.",
        )
    else:
        db.delete(member)
    try:
        db.commit()
    except IntegrityError:
        # A repeated click already joined this member.
        db.rollback()
    return describe_clubs(db, [club], user)[0]


@router.delete("/{club_id}")
def delete_club(
    club_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    club = db.query(Club).filter_by(id=club_id, owner_id=user.id).first()
    if club is None:
        raise HTTPException(404, "Club not found")
    # Its sessions carry on independently, keeping their host and attendees.
    db.query(SessionEvent).filter_by(club_id=club_id).update({"club_id": None})
    db.query(ClubMember).filter_by(club_id=club_id).delete()
    db.delete(club)
    db.commit()
    return {"deleted": True}
