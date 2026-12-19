from pydantic import BaseModel


class Comparison(BaseModel):
    sport: str = "running"
    athlete_id: str
    user_metrics: dict[str, float]
