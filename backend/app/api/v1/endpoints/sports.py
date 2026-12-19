from fastapi import APIRouter, Query

from app.services.leagues import registry, sportsdb, teams

router = APIRouter()


@router.get("")
async def list_leagues():
    return {"sports": [league.summary() for league in registry.LEAGUES.values()]}


@router.get("/teams/search")
async def search_teams(q: str = Query(..., min_length=2, max_length=100)):
    return {"teams": await sportsdb.search_teams(q)}


@router.get("/teams/{team_id}")
async def read_team(team_id: int):
    return {"team": await sportsdb.find_team(team_id)}


@router.get("/teams/{team_id}/events")
async def team_events(team_id: int):
    return await teams.team_schedule(team_id)


@router.get("/{league}")
async def league_events(league: str):
    return await registry.league_events(league)


@router.get("/{league}/standings")
async def league_standings(league: str):
    return await registry.league_standings(league)
