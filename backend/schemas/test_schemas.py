import re
from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

from db.models.test import SkillType
from schemas.test_content_schemas import (
    QuestionGroupSchema,
    TestContentPublicSchema,
    TestContentSchema,
    TestMetaSchema,
    TestPassageSchema,
    TestQuestionPublicSchema,
    TestQuestionSchema,
)

SLUG_PATTERN = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


def _validate_slug_value(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip().lower()
    if not cleaned or not SLUG_PATTERN.match(cleaned):
        raise ValueError(
            "Slug must contain only lowercase letters, numbers, and single hyphens (e.g. 'bees-on-guard')."
        )
    return cleaned


class TestBase(BaseModel):
    __test__ = False

    title: str = Field(min_length=1, max_length=255)
    skill_type: SkillType
    category: str | None = Field(default=None, max_length=100)
    content: TestContentSchema


class TestCreate(TestBase):
    __test__ = False

    slug: str | None = Field(default=None, max_length=255)
    is_published: bool = True

    @field_validator("slug")
    @classmethod
    def validate_slug(cls, value: str | None) -> str | None:
        return _validate_slug_value(value)


class TestUpdate(BaseModel):
    __test__ = False

    slug: str | None = Field(default=None, max_length=255)
    title: str | None = Field(default=None, min_length=1, max_length=255)
    skill_type: SkillType | None = None
    category: str | None = Field(default=None, max_length=100)
    is_published: bool | None = None
    content: TestContentSchema | None = None

    @field_validator("slug")
    @classmethod
    def validate_slug(cls, value: str | None) -> str | None:
        return _validate_slug_value(value)


class TestResponse(TestBase):
    __test__ = False

    id: UUID
    slug: str
    is_published: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TestPublicResponse(BaseModel):
    """Public test detail schema that excludes correct_answer values."""

    __test__ = False

    id: UUID
    slug: str
    title: str
    skill_type: SkillType
    category: str | None = None
    is_published: bool
    created_at: datetime
    content: TestContentPublicSchema

    model_config = ConfigDict(from_attributes=True)


class TestSummaryResponse(BaseModel):
    __test__ = False

    id: UUID
    slug: str
    title: str
    skill_type: SkillType
    category: str | None = None
    is_published: bool
    created_at: datetime
    meta: TestMetaSchema | None = None
    question_count: int = 0


class PaginatedTestSummaryResponse(BaseModel):
    __test__ = False

    items: list[TestSummaryResponse]
    total: int
    skip: int
    limit: int


__all__ = [
    "PaginatedTestSummaryResponse",
    "QuestionGroupSchema",
    "TestBase",
    "TestContentPublicSchema",
    "TestContentSchema",
    "TestCreate",
    "TestMetaSchema",
    "TestPassageSchema",
    "TestPublicResponse",
    "TestQuestionPublicSchema",
    "TestQuestionSchema",
    "TestResponse",
    "TestSummaryResponse",
    "TestUpdate",
]
