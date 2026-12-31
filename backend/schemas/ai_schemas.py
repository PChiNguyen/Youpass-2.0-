from typing import Literal

from pydantic import BaseModel, Field


class PayloadDetail(BaseModel):
    field_name: str
    description: str


class AIExplanationSchema(BaseModel):
    summary: str
    suggested_fix: str
    payload_details: list[PayloadDetail]


WritingCriterionKey = Literal[
    "task_response",
    "coherence_cohesion",
    "lexical_resource",
    "grammatical_range_accuracy",
]


class WritingCriterionScore(BaseModel):
    criterion: WritingCriterionKey
    label: str
    band: float = Field(ge=0.0, le=9.0)
    feedback: str


class WritingCorrectionItem(BaseModel):
    original: str
    suggestion: str
    reason: str


class WritingFeedbackSchema(BaseModel):
    overall_band: float = Field(ge=0.0, le=9.0)
    task_type: Literal["task1", "task2"]
    summary: str
    criteria: list[WritingCriterionScore]
    strengths: list[str]
    improvements: list[str]
    corrections: list[WritingCorrectionItem] = Field(default_factory=list)
    chart_overview: str | None = None
