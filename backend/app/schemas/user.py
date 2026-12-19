from pydantic import BaseModel, ConfigDict, Field, field_validator


class InterestCreate(BaseModel):
    name: str


class Interest(InterestCreate):
    model_config = ConfigDict(from_attributes=True)

    id: int


class User(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    full_name: str | None = None
    is_active: bool
    interests: list[Interest] = []


class UserUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=60)

    @field_validator("full_name")
    @classmethod
    def valid_name(cls, value):
        if value is None:
            return None
        value = value.strip()
        if len(value) < 2:
            raise ValueError("Use at least 2 characters")
        return value
