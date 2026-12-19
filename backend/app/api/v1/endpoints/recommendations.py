"""Explainable next actions from a member's interests and recorded activity."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.db.session import get_db
from app.models import Goal, User, Workout

router = APIRouter()

MAX_RECOMMENDATIONS = 4
ACTIVE_INTERESTS = {"running", "walking", "cycling", "swimming", "tennis", "hiking"}
LEAGUE_BY_INTEREST = {
    "football": "epl",
    "american football": "nfl",
    "basketball": "nba",
    "baseball": "mlb",
    "ice hockey": "nhl",
    "motorsport": "f1",
}


def suggestion(title: str, path: str, reason: str) -> dict:
    return {"title": title, "path": path, "reason": reason}


@router.get("")
def recommendations(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    interests = {interest.name.casefold() for interest in user.interests}
    items = []
    if interests & ACTIVE_INTERESTS:
        items.append(
            suggestion(
                "Find people to move with",
                "/local",
                "Matches the activities you enjoy.",
            )
        )
    if "esports" in interests:
        items.append(
            suggestion(
                "Catch an esports broadcast",
                "/watch?category=esports",
                "You selected esports in your interests.",
            )
        )
    items.extend(
        suggestion(
            f"Follow your next {interest} fixture",
            f"/matches?sport={league}",
            "Based on your selected sport.",
        )
        for interest, league in LEAGUE_BY_INTEREST.items()
        if interest in interests
    )
    if not db.query(Goal).filter_by(user_id=user.id).first():
        items.append(
            suggestion(
                "Give your week a goal",
                "/goals",
                "Create a target for sessions, time or distance.",
            )
        )
    if not db.query(Workout).filter_by(user_id=user.id).first():
        items.append(
            suggestion(
                "Make your first training entry",
                "/log-workout",
                "Your progress starts with one recorded activity.",
            )
        )
    if not interests:
        items.append(
            suggestion(
                "Choose the sports you enjoy",
                "/profile",
                "Your interests shape the suggestions you see.",
            )
        )
    return {"recommendations": items[:MAX_RECOMMENDATIONS]}
