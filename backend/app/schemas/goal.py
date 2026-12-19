from typing import Literal

from pydantic import BaseModel, Field


class GoalIn(BaseModel):
    title: str = Field(min_length=2, max_length=120)
    sport: str | None = Field(default=None, max_length=40)
    metric: Literal["sessions", "distance_m", "duration_sec"]
    target: float = Field(gt=0, le=10_000_000, allow_inf_nan=False)
    period: Literal["weekly", "monthly"] = "weekly"
