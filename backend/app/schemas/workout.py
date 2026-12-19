from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.core.time import as_utc


class WorkoutBase(BaseModel):
    sport: str
    duration_sec: int = Field(gt=0, le=604_800)
    distance_m: float | None = Field(
        default=None, ge=0, le=10_000_000, allow_inf_nan=False
    )
    elevation_m: float | None = Field(default=None, ge=0, allow_inf_nan=False)
    avg_power_w: float | None = Field(default=None, ge=0, allow_inf_nan=False)
    avg_hr: int | None = Field(default=None, ge=20, le=300)
    units: dict | None = None
    raw_metrics: dict | None = None
    notes: str | None = Field(default=None, max_length=2000)


class WorkoutCreate(WorkoutBase):
    started_at: str | None = None  # ISO 8601. The server uses now when omitted.


class WorkoutRead(WorkoutBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    started_at: datetime | None = None
    created_at: datetime | None = None

    @field_validator("started_at", "created_at")
    @classmethod
    def explicit_utc(cls, value):
        return as_utc(value) if value else value


class WorkoutList(BaseModel):
    workouts: list[WorkoutRead]
