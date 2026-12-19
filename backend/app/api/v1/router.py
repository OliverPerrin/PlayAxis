from fastapi import APIRouter

from app.api.v1.endpoints import (
    athletes,
    auth,
    clubs,
    community,
    contact,
    discovery,
    events,
    goals,
    places,
    recommendations,
    sessions,
    sports,
    streams,
    users,
    weather,
    workouts,
)

api_router = APIRouter()

# Accounts and personal records
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(users.router, prefix="/users", tags=["users"])
api_router.include_router(workouts.router, prefix="/workouts", tags=["workouts"])
api_router.include_router(goals.router, prefix="/goals", tags=["goals"])
api_router.include_router(
    recommendations.router, prefix="/recommendations", tags=["recommendations"]
)

# Community
api_router.include_router(clubs.router, prefix="/clubs", tags=["clubs"])
api_router.include_router(sessions.router, prefix="/sessions", tags=["sessions"])
api_router.include_router(community.router, prefix="/community", tags=["community"])
api_router.include_router(contact.router, prefix="/contact", tags=["contact"])

# Public provider data
api_router.include_router(sports.router, prefix="/sports", tags=["sports"])
api_router.include_router(events.router, prefix="/events", tags=["events"])
api_router.include_router(discovery.router, prefix="/discovery", tags=["discovery"])
api_router.include_router(places.router, tags=["places"])
api_router.include_router(streams.router, prefix="/streams", tags=["streams"])
api_router.include_router(weather.router, prefix="/weather", tags=["weather"])
api_router.include_router(athletes.router, prefix="/athletes", tags=["athletes"])
