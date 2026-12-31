from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

RubricTaskType = Literal["task1", "task2", "both"]
RubricDocType = Literal["descriptor", "anchor_essay", "guideline"]
WritingTaskType = Literal["task1", "task2"]
SubmissionStatus = Literal["pending", "processing", "completed", "failed"]


class RubricDocCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    task_type: RubricTaskType = "both"
    doc_type: RubricDocType = "guideline"
    content: str = Field(min_length=10, max_length=25_000)
    is_active: bool = True


class RubricDocUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    task_type: RubricTaskType | None = None
    doc_type: RubricDocType | None = None
    content: str | None = Field(default=None, min_length=10, max_length=25_000)
    is_active: bool | None = None


class RubricDocResponse(BaseModel):
    id: UUID
    title: str
    task_type: str
    doc_type: str
    content: str
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class WritingSubmissionCreate(BaseModel):
    test_id: UUID
    task_type: WritingTaskType
    prompt: str = Field(min_length=10, max_length=3_000)
    essay: str = Field(min_length=50, max_length=12_000)
    target_band: float | None = Field(default=None, ge=0.0, le=9.0)
    image_base64: str | None = Field(default=None, max_length=6_000_000)


class WritingSubmissionAcceptedResponse(BaseModel):
    submission_id: UUID
    status: SubmissionStatus
