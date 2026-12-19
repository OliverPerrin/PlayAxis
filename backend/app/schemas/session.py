from datetime import UTC, datetime

from pydantic import BaseModel, Field, field_validator, model_validator

from app.core.time import as_utc, utc_now


class SessionIn(BaseModel):
    title: str = Field(min_length=3, max_length=160)
    sport: str = Field(min_length=2, max_length=40)
    description: str = Field(min_length=10, max_length=3000)
    city: str = Field(min_length=2, max_length=100)
    venue: str = Field(min_length=2, max_length=180)
    starts_at: datetime
    club_id: int | None = Field(default=None, gt=0)
    latitude: float | None = Field(default=None, ge=-85, le=85, allow_inf_nan=False)
    longitude: float | None = Field(default=None, ge=-180, le=180, allow_inf_nan=False)

    @field_validator("title", "sport", "description", "city", "venue", mode="before")
    @classmethod
    def strip_text(cls, value):
        return value.strip() if isinstance(value, str) else value

    @model_validator(mode="after")
    def valid_time_and_place(self):
        self.starts_at = as_utc(self.starts_at).astimezone(UTC)
        if self.starts_at <= utc_now():
            raise ValueError("Choose a future date and time")
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("Provide both map coordinates or neither")
        return self
