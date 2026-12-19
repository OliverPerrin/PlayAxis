from fastapi import APIRouter, Query

from app.services.places import nearby_places
from app.services.provider_http import get_json

router = APIRouter()


@router.get("/places")
async def list_places(
    lat: float = Query(..., ge=-85, le=85),
    lon: float = Query(..., ge=-180, le=180),
    radius: int = Query(1500, ge=300, le=5000),
):
    return await nearby_places(lat, lon, radius)


@router.get("/locations")
async def search_locations(q: str = Query(..., min_length=2, max_length=100)):
    data = await get_json(
        "https://geocoding-api.open-meteo.com/v1/search",
        {"name": q, "count": 6, "language": "en", "format": "json"},
        ttl=86400,
    )
    return {"locations": data.get("results") or [], "source": "Open-Meteo / GeoNames"}
