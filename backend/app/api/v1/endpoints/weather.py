from fastapi import APIRouter, Query

from app.schemas.weather import WeatherResponse
from app.services.weather import fetch_weather

router = APIRouter()


@router.get("", response_model=WeatherResponse)
async def read_weather(
    lat: float = Query(..., ge=-90, le=90),
    lon: float = Query(..., ge=-180, le=180),
    hourly: bool = Query(False, description="Include hourly forecast"),
    hours: int = Query(
        0, ge=0, le=72, description="Limit number of hourly points if hourly=true"
    ),
):
    return await fetch_weather(lat, lon, hourly, hours)
