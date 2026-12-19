from pydantic import BaseModel, Field, field_validator


class ClubIn(BaseModel):
    name: str = Field(min_length=3, max_length=100)
    sport: str = Field(min_length=2, max_length=40)
    city: str = Field(min_length=2, max_length=100)
    description: str = Field(min_length=10, max_length=2000)

    @field_validator("*", mode="before")
    @classmethod
    def strip_text(cls, value):
        return value.strip() if isinstance(value, str) else value
