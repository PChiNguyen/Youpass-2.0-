import re
from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from db.models.test import SkillType

SLUG_PATTERN = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


class TestMetaSchema(BaseModel):
    attempts_count: int = Field(default=0, ge=0)
    duration_minutes: int | None = Field(default=None, ge=1)
    cover_gradient: str | None = None
    question_types: list[str] = Field(default_factory=list)

    model_config = ConfigDict(extra="allow")


class TestPassageSchema(BaseModel):
    id: str | None = Field(default=None, min_length=1)
    label: str | None = Field(default=None, min_length=1)
    title: str = Field(min_length=1)
    paragraphs: list[str] = Field(default_factory=list)


class QuestionGroupSchema(BaseModel):
    id: str = Field(min_length=1)
    passage_id: str | None = Field(default=None, min_length=1)
    title: str = Field(min_length=1)
    type: str = Field(min_length=1)
    instructions: str = ""
    question_ids: list[str] = Field(default_factory=list)


class TestQuestionSchema(BaseModel):
    id: str = Field(min_length=1)
    number: int | None = Field(default=None, ge=1)
    type: str | None = None
    prompt: str | None = None
    options: list[str] | None = None
    correct_answer: str | list[str] | None = None

    model_config = ConfigDict(extra="allow")


class TestContentSchema(BaseModel):
    meta: TestMetaSchema | None = None
    passage: TestPassageSchema | None = None
    passages: list[TestPassageSchema] | None = Field(default=None, min_length=1)
    audio_url: str | None = None
    transcript: list[str] | None = None
    question_groups: list[QuestionGroupSchema] = Field(default_factory=list)
    questions: list[TestQuestionSchema] = Field(default_factory=list)

    model_config = ConfigDict(extra="allow")

    @model_validator(mode="after")
    def validate_question_integrity(self) -> "TestContentSchema":
        if self.passage is not None and self.passages is not None:
            raise ValueError("Provide either 'passage' or 'passages', not both.")

        seen_passage_ids: set[str] = set()
        if self.passages is not None:
            for passage in self.passages:
                if not passage.id:
                    raise ValueError("Each item in 'passages' must define a non-empty 'id'.")
                if passage.id in seen_passage_ids:
                    raise ValueError(f"Duplicate passage id '{passage.id}' in test content.")
                seen_passage_ids.add(passage.id)

        seen_ids: set[str] = set()
        for q in self.questions:
            if q.id in seen_ids:
                raise ValueError(f"Duplicate question id '{q.id}' in test content.")
            seen_ids.add(q.id)

        seen_group_ids: set[str] = set()
        for group in self.question_groups:
            if group.id in seen_group_ids:
                raise ValueError(f"Duplicate question group id '{group.id}' in test content.")
            seen_group_ids.add(group.id)

            if self.passages is not None:
                if not group.passage_id:
                    raise ValueError(
                        f"Question group '{group.id}' must define 'passage_id' when 'passages' is used."
                    )
                if group.passage_id not in seen_passage_ids:
                    raise ValueError(
                        f"Question group '{group.id}' references unknown passage_id '{group.passage_id}'."
                    )
            elif group.passage_id is not None:
                valid_single_id = self.passage.id if self.passage is not None else None
                if valid_single_id is None or group.passage_id != valid_single_id:
                    raise ValueError(
                        f"Question group '{group.id}' references unknown passage_id '{group.passage_id}'."
                    )

            for q_id in group.question_ids:
                if q_id not in seen_ids:
                    raise ValueError(
                        f"Question group '{group.id}' references unknown question_id '{q_id}'."
                    )

        return self


def _validate_slug_value(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip().lower()
    if not cleaned or not SLUG_PATTERN.match(cleaned):
        raise ValueError(
            "Slug must contain only lowercase letters, numbers, and single hyphens (e.g. 'bees-on-guard')."
        )
    return cleaned


# 1. Base Test Schema
class TestBase(BaseModel):
    __test__ = False

    title: str = Field(min_length=1, max_length=255)
    skill_type: SkillType
    category: str | None = Field(default=None, max_length=100)
    content: TestContentSchema


# 2. Schema for Creating a Test
class TestCreate(TestBase):
    __test__ = False

    slug: str | None = Field(default=None, max_length=255)
    is_published: bool = True

    @field_validator("slug")
    @classmethod
    def validate_slug(cls, value: str | None) -> str | None:
        return _validate_slug_value(value)


# 3. Schema for Updating a Test (PATCH)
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


# 4. Schema for Returning Full Test Detail Data
class TestResponse(TestBase):
    __test__ = False

    id: UUID
    slug: str
    is_published: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# 5. Lightweight Catalog Summary & Paginated Envelope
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
