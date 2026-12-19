from sqlalchemy.orm import Session

from app.models import Workout


def get_workout(db: Session, user_id: int, workout_id: int) -> Workout | None:
    return db.query(Workout).filter_by(id=workout_id, user_id=user_id).first()


def list_workouts(db: Session, user_id: int, skip: int, limit: int) -> list[Workout]:
    return (
        db.query(Workout)
        .filter_by(user_id=user_id)
        .order_by(Workout.started_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
