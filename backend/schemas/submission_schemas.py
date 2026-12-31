from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

from db.models.test import SkillType

MAX_SUBMISSION_ANSWERS = 200
MAX_ANSWER_KEY_LEN = 64
MAX_ANSWER_TEXT_LEN = 10_000
MAX_ANSWER_LIST_ITEMS = 20


def _validate_single_answer_value(key: str, value: Any) -> None:
    if len(key) > MAX_ANSWER_KEY_LEN:
        raise ValueError(f"Answer key '{key[:16]}...' exceeds {MAX_ANSWER_KEY_LEN} characters.")

    if value is None:
        return

    if isinstance(value, str | int | float | bool):
        if len(str(value)) > MAX_ANSWER_TEXT_LEN:
            raise ValueError(f"Answer for question '{key}' exceeds maximum length.")
        return

    if isinstance(value, list):
        if len(value) > MAX_ANSWER_LIST_ITEMS:
            raise ValueError(
                f"Answer list for question '{key}' exceeds {MAX_ANSWER_LIST_ITEMS} items."
            )
        for item in value:
            if not isinstance(item, str | int | float | bool) or len(str(item)) > 1_000:
                raise ValueError(f"Invalid answer item for question '{key}'.")
        return

    raise ValueError(f"Unsupported answer value type for question '{key}'.")


class SubmissionBase(BaseModel):
    test_id: UUID
    user_answers: dict[str, Any]


class SubmissionCreate(SubmissionBase):
    @field_validator("user_answers")
    @classmethod
    def validate_user_answers_bounds(cls, value: dict[str, Any]) -> dict[str, Any]:
        if len(value) > MAX_SUBMISSION_ANSWERS:
            raise ValueError(
                f"Submissions cannot contain more than {MAX_SUBMISSION_ANSWERS} answer entries."
            )
        for key, answer_val in value.items():
            _validate_single_answer_value(key, answer_val)
        return value


class SubmissionUpdate(BaseModel):
    raw_score: float | None = None
    achieved_band: float | None = None
    user_answers: dict[str, Any] | None = None


class SubmissionResponse(SubmissionBase):
    id: UUID
    user_id: UUID
    raw_score: float | None = None
    achieved_band: float | None = None
    status: str = "completed"
    ai_feedback: dict[str, Any] | None = None
    submitted_at: datetime

    model_config = ConfigDict(from_attributes=True)


class BestScoreSummary(BaseModel):
    best_band: float | None = None
    best_raw_score: float | None = None


class SubmissionReviewItem(BaseModel):
    question_id: str
    question_number: int | None = None
    question_type: str | None = None
    prompt: str = ""
    user_answer: str = ""
    correct_answer: str = ""
    is_correct: bool


class SubmissionDetailResponse(SubmissionResponse):
    review_items: list[SubmissionReviewItem] = Field(default_factory=list)


class SubmissionHistoryItem(BaseModel):
    id: UUID
    test_id: UUID
    test_title: str
    skill_type: SkillType
    category: str | None = None
    raw_score: float | None = None
    total_questions: int = 0
    achieved_band: float | None = None
    status: str = "completed"
    submitted_at: datetime


class ErrorTypeSummary(BaseModel):
    skill_type: SkillType
    question_type: str
    error_count: int
    total_attempted: int


class QuestionErrorItem(BaseModel):
    submission_id: UUID
    test_id: UUID
    test_title: str
    skill_type: SkillType
    category: str | None = None
    question_id: str
    question_number: int | None = None
    question_type: str
    prompt: str
    user_answer: str
    correct_answer: str
    submitted_at: datetime


class DashboardSubmissionsResponse(BaseModel):
    history: list[SubmissionHistoryItem]
    error_summary: list[ErrorTypeSummary]
    errors: list[QuestionErrorItem]
