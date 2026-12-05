from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict, field_validator


class FeedbackCreate(BaseModel):
    business_id: int
    source_id: int
    content: str = Field(min_length=1)
    rating: float | None = Field(default=None, ge=0, le=5)
    language: str | None = None
    product_name: str | None = None

    @field_validator("content")
    @classmethod
    def validate_content(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("Feedback content cannot be empty")

        return value


class FeedbackResponse(BaseModel):
    id: int
    business_id: int
    source_id: int
    content: str
    rating: float | None
    language: str | None
    product_name: str | None
    created_at: datetime | None

    model_config = ConfigDict(from_attributes=True)

class FeedbackUpdate(BaseModel):
    content: str | None = Field(default=None, min_length=1)
    rating: float | None = Field(default=None, ge=0, le=5)
    language: str | None = None
    product_name: str | None = None

    @field_validator("content")
    @classmethod
    def validate_content(cls, value):
        if value is None:
            return value

        value = value.strip()

        if not value:
            raise ValueError("Feedback content cannot be empty")

        return value