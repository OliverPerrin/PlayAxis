from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.core.time import parse_zone
from app.db.session import get_db
from app.models import Goal, User, Workout
from app.schemas.goal import GoalIn

router = APIRouter()


def period_start(period: str, now: datetime) -> datetime:
    """Midnight on Monday, or on the first of the month, in the member's timezone."""
    midnight = now.replace(hour=0, minute=0, second=0, microsecond=0)
    if period == "weekly":
        return midnight - timedelta(days=midnight.weekday())
    return midnight.replace(day=1)


def activity_totals(db: Session, user: User, start: datetime, end: datetime):
    """One row of totals per sport. Column names match the goal metrics."""
    return (
        db.query(
            Workout.sport,
            func.count(Workout.id).label("sessions"),
            func.coalesce(func.sum(Workout.distance_m), 0).label("distance_m"),
            func.coalesce(func.sum(Workout.duration_sec), 0).label("duration_sec"),
        )
        .filter(
            Workout.user_id == user.id,
            Workout.started_at >= start.astimezone(UTC),
            Workout.started_at <= end.astimezone(UTC),
        )
        .group_by(Workout.sport)
        .all()
    )


@router.get("")
def list_goals(
    tz: str = Query("UTC", min_length=1, max_length=80),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    now = datetime.now(parse_zone(tz))
    goals = db.query(Goal).filter_by(user_id=user.id).order_by(Goal.id.desc()).all()
    # Aggregate once per period, however many goals or workouts there are.
    starts = {period: period_start(period, now) for period in {g.period for g in goals}}
    totals = {
        period: activity_totals(db, user, start, now)
        for period, start in starts.items()
    }

    def progress(goal: Goal) -> float:
        return sum(
            getattr(row, goal.metric)
            for row in totals[goal.period]
            if not goal.sport or row.sport == goal.sport
        )

    return {
        "goals": [
            {
                "id": goal.id,
                "title": goal.title,
                "sport": goal.sport,
                "metric": goal.metric,
                "target": goal.target,
                "period": goal.period,
                "progress": progress(goal),
                "percent": min(100, progress(goal) / goal.target * 100),
                "period_start": starts[goal.period].isoformat(),
            }
            for goal in goals
        ],
        "timezone": tz,
    }


@router.post("", status_code=201)
def create_goal(
    body: GoalIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if not body.title.strip():
        raise HTTPException(422, "Name your goal")
    goal = Goal(user_id=user.id, **body.model_dump())
    db.add(goal)
    db.commit()
    return {"id": goal.id}


@router.delete("/{goal_id}")
def delete_goal(
    goal_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    goal = db.query(Goal).filter_by(id=goal_id, user_id=user.id).first()
    if goal is None:
        raise HTTPException(404, "Goal not found")
    db.delete(goal)
    db.commit()
    return {"deleted": True}
