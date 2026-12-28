from urllib.parse import urlparse

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


def _validate_audio_url(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return ""
    if cleaned.startswith("//"):
        raise ValueError("audio_url must not use a protocol-relative '//' URL.")
    if cleaned.startswith("/"):
        return cleaned
    parsed = urlparse(cleaned)
    if parsed.scheme in {"http", "https"} and parsed.netloc:
        return cleaned
    raise ValueError(
        "audio_url must be empty, a root-relative '/...' path, or a valid http(s) URL."
    )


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


class TestQuestionPublicSchema(BaseModel):
    """Student-safe question projection that strips correct_answer and extra grading keys."""

    id: str = Field(min_length=1)
    number: int | None = Field(default=None, ge=1)
    type: str | None = None
    prompt: str | None = None
    text: str | None = None
    options: list[str] | None = None

    model_config = ConfigDict(extra="ignore")


class TestContentPublicSchema(BaseModel):
    """Student-safe test content projection without answer keys or listening transcripts."""

    meta: TestMetaSchema | None = None
    passage: TestPassageSchema | None = None
    passages: list[TestPassageSchema] | None = Field(default=None, min_length=1)
    audio_url: str | None = None
    question_groups: list[QuestionGroupSchema] = Field(default_factory=list)
    questions: list[TestQuestionPublicSchema] = Field(default_factory=list)

    model_config = ConfigDict(extra="ignore")


class TestContentSchema(BaseModel):
    meta: TestMetaSchema | None = None
    passage: TestPassageSchema | None = None
    passages: list[TestPassageSchema] | None = Field(default=None, min_length=1)
    audio_url: str | None = None
    transcript: list[str] | None = None
    question_groups: list[QuestionGroupSchema] = Field(default_factory=list)
    questions: list[TestQuestionSchema] = Field(default_factory=list)

    model_config = ConfigDict(extra="allow")

    @field_validator("audio_url")
    @classmethod
    def validate_audio_url(cls, value: str | None) -> str | None:
        return _validate_audio_url(value)

    def _collect_passage_ids(self) -> set[str]:
        if self.passage is not None and self.passages is not None:
            raise ValueError("Provide either 'passage' or 'passages', not both.")

        seen_passage_ids: set[str] = set()
        if self.passages is None:
            return seen_passage_ids

        for passage in self.passages:
            if not passage.id:
                raise ValueError("Each item in 'passages' must define a non-empty 'id'.")
            if passage.id in seen_passage_ids:
                raise ValueError(f"Duplicate passage id '{passage.id}' in test content.")
            seen_passage_ids.add(passage.id)

        return seen_passage_ids

    def _collect_question_ids(self) -> set[str]:
        seen_ids: set[str] = set()
        for q in self.questions:
            if q.id in seen_ids:
                raise ValueError(f"Duplicate question id '{q.id}' in test content.")
            seen_ids.add(q.id)
        return seen_ids

    def _validate_group_passage_link(
        self, group: QuestionGroupSchema, seen_passage_ids: set[str]
    ) -> None:
        if self.passages is not None:
            if not group.passage_id:
                raise ValueError(
                    f"Question group '{group.id}' must define 'passage_id' when 'passages' is used."
                )
            if group.passage_id not in seen_passage_ids:
                raise ValueError(
                    f"Question group '{group.id}' references unknown passage_id '{group.passage_id}'."
                )
            return

        if group.passage_id is not None:
            valid_single_id = self.passage.id if self.passage is not None else None
            if valid_single_id is None or group.passage_id != valid_single_id:
                raise ValueError(
                    f"Question group '{group.id}' references unknown passage_id '{group.passage_id}'."
                )

    @model_validator(mode="after")
    def validate_question_integrity(self) -> "TestContentSchema":
        seen_passage_ids = self._collect_passage_ids()
        seen_question_ids = self._collect_question_ids()

        seen_group_ids: set[str] = set()
        for group in self.question_groups:
            if group.id in seen_group_ids:
                raise ValueError(f"Duplicate question group id '{group.id}' in test content.")
            seen_group_ids.add(group.id)

            self._validate_group_passage_link(group, seen_passage_ids)

            for q_id in group.question_ids:
                if q_id not in seen_question_ids:
                    raise ValueError(
                        f"Question group '{group.id}' references unknown question_id '{q_id}'."
                    )

        return self
