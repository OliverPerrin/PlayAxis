from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.core.activities import ACTIVITIES
from app.core.time import as_utc, utc_now
from app.crud.workout import get_workout, list_workouts
from app.db.session import get_db
from app.models import User, Workout
from app.schemas.workout import WorkoutCreate, WorkoutList, WorkoutRead

router = APIRouter()


def parse_start(value: str) -> datetime:
    """Read an ISO 8601 start time as UTC, rejecting times in the future."""
    try:
        start = datetime.fromisoformat(value.replace("Z", "+00:00"))
        start = as_utc(start).astimezone(UTC)
    except (ValueError, OverflowError):
        start = None
    if start is None or start > utc_now():
        raise HTTPException(422, "Choose a valid start time in the past")
    return start


def submitted_values(workout: WorkoutCreate) -> dict:
    """Only the fields the client sent, so an edit leaves the others untouched."""
    if workout.sport not in ACTIVITIES:
        raise HTTPException(422, "Choose a supported activity")
    values = workout.model_dump(exclude_unset=True)
    started_at = values.pop("started_at", None)
    if started_at:
        values["started_at"] = parse_start(started_at)
    return values


def owned_workout(
    workout_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Workout:
    workout = get_workout(db, user.id, workout_id)
    if workout is None:
        raise HTTPException(404, "Workout not found")
    return workout


@router.get("", response_model=WorkoutList)
def my_workouts(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return {"workouts": list_workouts(db, user.id, skip, limit)}


@router.post("", response_model=WorkoutRead)
def create_workout(
    body: WorkoutCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    workout = Workout(user_id=user.id, **submitted_values(body))
    db.add(workout)
    db.commit()
    return workout


@router.get("/{workout_id}", response_model=WorkoutRead)
def read_workout(workout: Workout = Depends(owned_workout)):
    return workout


@router.put("/{workout_id}", response_model=WorkoutRead)
def edit_workout(
    body: WorkoutCreate,
    workout: Workout = Depends(owned_workout),
    db: Session = Depends(get_db),
):
    for name, value in submitted_values(body).items():
        setattr(workout, name, value)
    db.commit()
    return workout


@router.delete("/{workout_id}")
def delete_workout(
    workout: Workout = Depends(owned_workout), db: Session = Depends(get_db)
):
    db.delete(workout)
    db.commit()
    return {"deleted": True}
