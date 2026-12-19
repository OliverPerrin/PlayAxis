from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.core.time import as_utc, timestamp
from app.crud.user import get_or_create_interest
from app.db.session import get_db
from app.models import (
    Club,
    ClubMember,
    CommunityComment,
    CommunityPost,
    Goal,
    SessionAttendee,
    SessionEvent,
    User,
    Workout,
)
from app.schemas.user import InterestCreate, UserUpdate
from app.schemas.user import User as UserRead
from app.schemas.workout import WorkoutRead

router = APIRouter()


@router.get("/me", response_model=UserRead)
def read_profile(user: User = Depends(get_current_user)):
    return user


@router.put("/me", response_model=UserRead)
def update_profile(
    body: UserUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if body.full_name is not None:
        taken = (
            db.query(User)
            .filter(User.full_name == body.full_name, User.id != user.id)
            .first()
        )
        if taken:
            raise HTTPException(409, "This username is already in use")
        user.full_name = body.full_name
        db.commit()
    return user


@router.post("/me/interests", response_model=UserRead)
def replace_interests(
    interests: list[InterestCreate],
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    names = dict.fromkeys(interest.name for interest in interests)
    user.interests = [get_or_create_interest(db, name) for name in names]
    db.commit()
    return user


def pick(record, *names: str) -> dict:
    """Copy the named columns, labelling stored datetimes as UTC."""
    values = {name: getattr(record, name) for name in names}
    return {
        name: as_utc(value) if isinstance(value, datetime) else value
        for name, value in values.items()
    }


@router.get("/me/export")
def export_account(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    """Everything the member has created, without passwords or other people's data."""

    def owned(model, **criteria):
        criteria = criteria or {"user_id": user.id}
        return db.query(model).filter_by(**criteria).order_by(model.id)

    joined_clubs = (
        db.query(Club)
        .join(ClubMember, ClubMember.club_id == Club.id)
        .filter(ClubMember.user_id == user.id)
    )
    return {
        "exported_at": timestamp(),
        "profile": {
            "id": user.id,
            "email": user.email,
            "name": user.full_name,
            "interests": [interest.name for interest in user.interests],
        },
        "workouts": [WorkoutRead.model_validate(row) for row in owned(Workout)],
        "goals": [
            pick(row, "id", "title", "sport", "metric", "target", "period")
            for row in owned(Goal)
        ],
        "clubs": [pick(row, "id", "name", "sport", "city") for row in joined_clubs],
        "organised_sessions": [
            pick(
                row,
                "id",
                "title",
                "sport",
                "description",
                "city",
                "venue",
                "starts_at",
                "latitude",
                "longitude",
            )
            for row in owned(SessionEvent, host_id=user.id)
        ],
        "joined_sessions": [row.session_id for row in owned(SessionAttendee)],
        "posts": [
            pick(row, "id", "content", "sport", "created_at")
            for row in owned(CommunityPost)
        ],
        "comments": [
            pick(row, "id", "post_id", "content", "created_at")
            for row in owned(CommunityComment)
        ],
    }
