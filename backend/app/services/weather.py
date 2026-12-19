"""Current conditions and hourly forecast from Open-Meteo. No key needed."""

from datetime import datetime, timedelta, timezone

from fastapi import HTTPException

from app.core.config import settings
from app.schemas.weather import WeatherCurrent, WeatherHourlyPoint, WeatherResponse
from app.services.provider_http import get_json

DESCRIPTIONS = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Freezing fog",
    51: "Light drizzle",
    53: "Drizzle",
    55: "Heavy drizzle",
    56: "Freezing drizzle",
    57: "Freezing drizzle",
    61: "Light rain",
    63: "Rain",
    65: "Heavy rain",
    66: "Freezing rain",
    67: "Freezing rain",
    71: "Light snow",
    73: "Snow",
    75: "Heavy snow",
    77: "Snow grains",
    80: "Rain showers",
    81: "Rain showers",
    82: "Heavy showers",
    85: "Snow showers",
    86: "Heavy snow showers",
    95: "Thunderstorms",
    96: "Thunderstorms with hail",
    99: "Thunderstorms with hail",
}


KM_TO_MILES = 0.621371


async def fetch_weather(
    lat: float, lon: float, hourly: bool = False, hours: int = 0
) -> WeatherResponse:
    params = {
        "latitude": lat,
        "longitude": lon,
        "current": "temperature_2m,weather_code,wind_speed_10m",
        "timezone": "auto",
    }
    if hourly:
        params["hourly"] = "temperature_2m,weather_code"
        params["forecast_hours"] = hours or 24
    data = await get_json(
        f"{settings.WEATHER_API_URL.rstrip('/')}/forecast", params, ttl=600
    )
    try:
        return to_weather(lat, lon, data, hourly)
    except (KeyError, TypeError, ValueError) as exc:
        raise HTTPException(
            502, "The weather provider sent an unreadable forecast. Please try again."
        ) from exc


def to_weather(lat: float, lon: float, data: dict, hourly: bool) -> WeatherResponse:
    local_zone = timezone(timedelta(seconds=data.get("utc_offset_seconds", 0)))

    def local_time(value: str) -> str:
        return datetime.fromisoformat(value).replace(tzinfo=local_zone).isoformat()

    current = data["current"]
    celsius, wind_kmh = current["temperature_2m"], current["wind_speed_10m"]
    code = current["weather_code"]
    forecast = data.get("hourly", {})
    points = zip(
        forecast.get("time", []),
        forecast.get("temperature_2m", []),
        forecast.get("weather_code", []),
    )
    return WeatherResponse(
        latitude=lat,
        longitude=lon,
        current=WeatherCurrent(
            temperature_c=celsius,
            temperature_f=celsius * 9 / 5 + 32,
            windspeed_kmh=wind_kmh,
            windspeed_mph=wind_kmh * KM_TO_MILES,
            weather_code=code,
            description=DESCRIPTIONS.get(code, "Weather observation"),
            observation_time=local_time(current["time"]),
        ),
        hourly=(
            [
                WeatherHourlyPoint(
                    time=local_time(time), temperature_c=temperature, weather_code=point
                )
                for time, temperature, point in points
            ]
            if hourly
            else None
        ),
    )
