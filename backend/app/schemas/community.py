from pydantic import BaseModel, Field, field_validator


class PostIn(BaseModel):
    content: str = Field(min_length=1, max_length=2000)
    sport: str = Field(default="general", max_length=40)

    @field_validator("content")
    @classmethod
    def strip_content(cls, value):
        value = value.strip()
        if not value:
            raise ValueError("Write a message first")
        return value


class CommentIn(PostIn):
    content: str = Field(min_length=1, max_length=1000)
