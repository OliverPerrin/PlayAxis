"""Compare a member's result with a dated reference performance."""

from fastapi import APIRouter, HTTPException, Query

from app.schemas.athlete import Comparison
from app.services.benchmarks import BENCHMARKS

router = APIRouter()

MAX_TIME_SEC = 36_000
MAX_DISTANCE_M = 1_000_000


@router.post("/compare")
async def compare(body: Comparison):
    reference = next(
        (
            b
            for b in BENCHMARKS
            if (b["id"], b["sport"]) == (body.athlete_id, body.sport)
        ),
        None,
    )
    if reference is None:
        raise HTTPException(404, "No verified reference performance for this selection")
    # The cycling reference is the hour record: a fixed time, so distance varies.
    by_distance = reference["sport"] == "cycling"
    metric, limit = (
        ("distance_m", MAX_DISTANCE_M) if by_distance else ("time_sec", MAX_TIME_SEC)
    )
    value = body.user_metrics.get(metric)
    if value is None or not 0 < value <= limit:
        raise HTTPException(422, "Enter a positive, finite comparison value")
    ratio = value / reference[metric]
    return {
        "sport": reference["sport"],
        "athlete_id": reference["id"],
        "athlete_name": reference["name"],
        "source": reference["source"],
        "performance_date": reference["date"],
        "metrics": [
            {
                "metric": metric,
                "athlete_value": reference[metric],
                "user_value": value,
                "delta": value - reference[metric],
                "ratio": ratio,
                "time_ratio": None if by_distance else ratio,
                "percentile": None,
            }
        ],
    }


@router.get("/{sport}")
async def list_athletes(sport: str, q: str = "", limit: int = Query(50, ge=1, le=100)):
    athletes = [
        benchmark
        for benchmark in BENCHMARKS
        if benchmark["sport"] == sport and q.casefold() in benchmark["name"].casefold()
    ]
    return {
        "sport": sport,
        "athletes": athletes[:limit],
        "coverage": "Dated performances from World Athletics, UCI and World Aquatics. Compare the stated event and conditions.",
    }
