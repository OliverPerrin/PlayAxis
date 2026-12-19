from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.api.dependencies import get_optional_user
from app.api.v1.endpoints.sessions import describe_sessions, find_session
from app.db.session import get_db
from app.models import User
from app.services.catalogue import get_catalogue, matching, next_per_league, within
from app.services.discovery.search import local_event_detail
from app.services.leagues.registry import event_detail, find_league

router = APIRouter()


@router.get("")
async def list_events(
    q: str = Query("", max_length=150),
    sport: str | None = None,
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=200),
    min_lat: float | None = Query(None, ge=-90, le=90),
    max_lat: float | None = Query(None, ge=-90, le=90),
    min_lon: float | None = Query(None, ge=-180, le=180),
    max_lon: float | None = Query(None, ge=-180, le=180),
    highlights: bool = False,
):
    league = find_league(sport).key if sport else None
    bounds = [min_lat, max_lat, min_lon, max_lon]
    has_bounds = any(bound is not None for bound in bounds)
    if has_bounds:
        if None in bounds:
            raise HTTPException(422, "Provide all four map bounds")
        if min_lat > max_lat or min_lon > max_lon:
            raise HTTPException(422, "Invalid map bounds")

    catalogue = await get_catalogue(league)
    events = matching(catalogue["events"], q)
    if has_bounds:
        events = within(events, *bounds)
    if highlights:
        events = next_per_league(events)
    return {
        "events": events[(page - 1) * limit : page * limit],
        "total": len(events),
        "page": page,
        "updated_at": catalogue["updated_at"],
        "sources": catalogue["sources"],
        "unavailable": catalogue["unavailable"],
    }


@router.get("/{event_id}")
async def read_event(
    event_id: str,
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
):
    """Find an event in whichever source issued its id."""
    source, _, local_id = event_id.partition("-")
    if source == "local" and local_id.isdigit():
        return describe_sessions(db, [find_session(int(local_id), db)], user)[0]
    if source in {"localweb", "tm"}:
        return await local_event_detail(event_id)
    return await event_detail(event_id)
