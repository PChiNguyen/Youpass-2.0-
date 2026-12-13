from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from db.models.test import SkillType


# 1. Base Submission Schema
class SubmissionBase(BaseModel):
    test_id: UUID
    user_answers: dict[str, Any]  # Stores user submitted answers matching question IDs


# 2. Schema for Submitting Test Answers (Request payload from user)
class SubmissionCreate(SubmissionBase):
    pass  # user_id is injected automatically from the JWT authentication token in API routes


# 3. Schema for Updating Submission (e.g., automated grading or instructor feedback)
class SubmissionUpdate(BaseModel):
    raw_score: float | None = None
    achieved_band: float | None = None
    user_answers: dict[str, Any] | None = None


# 4. Schema for Returning Submission Results (Response payload)
class SubmissionResponse(SubmissionBase):
    id: UUID
    user_id: UUID
    raw_score: float | None = None
    achieved_band: float | None = None
    submitted_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SubmissionHistoryItem(BaseModel):
    id: UUID
    test_id: UUID
    test_title: str
    skill_type: SkillType
    category: str | None = None
    raw_score: float | None = None
    total_questions: int = 0
    achieved_band: float | None = None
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
