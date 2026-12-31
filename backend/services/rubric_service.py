import uuid
from pathlib import Path
from typing import Literal

from sqlalchemy.orm import Session

from core.exceptions import AppException, ResourceNotFoundError
from db.models.rubric_doc import RubricDoc
from repo.rubric_repo import RubricRepo
from schemas.writing_schemas import (
    RubricDocCreate,
    RubricDocType,
    RubricDocUpdate,
    RubricTaskType,
)

ALLOWED_RUBRIC_EXTENSIONS = frozenset({".txt", ".md"})
MAX_RUBRIC_UPLOAD_BYTES = 100_000
MAX_RUBRIC_CONTEXT_CHARS = 25_000
DEFAULT_RUBRICS_DIR = Path(__file__).resolve().parents[1] / "data" / "rubrics" / "writing"

DEFAULT_RUBRIC_SEED_SPECS: tuple[tuple[str, str, RubricTaskType, RubricDocType], ...] = (
    (
        "task1-academic-descriptors.md",
        "Official Task 1 Academic Band Descriptors & Anchors",
        "task1",
        "descriptor",
    ),
    (
        "task2-essay-descriptors.md",
        "Official Task 2 Essay Band Descriptors & Anchors",
        "task2",
        "descriptor",
    ),
)


def _load_fallback_rubrics_from_disk(task_type: Literal["task1", "task2"]) -> str:
    sections: list[str] = []
    for filename, title, spec_task, _ in DEFAULT_RUBRIC_SEED_SPECS:
        if spec_task not in (task_type, "both"):
            continue
        file_path = DEFAULT_RUBRICS_DIR / filename
        if file_path.is_file():
            text = file_path.read_text(encoding="utf-8").strip()
            if text:
                sections.append(f"### {title}\n{text}")
    return "\n\n".join(sections)[:MAX_RUBRIC_CONTEXT_CHARS]


class RubricService:
    def __init__(self, db_session: Session):
        self.rubric_repo = RubricRepo(db_session)

    def create_doc(self, doc_in: RubricDocCreate) -> RubricDoc:
        data = doc_in.model_dump()
        data["title"] = data["title"].strip()
        data["content"] = data["content"].strip()
        return self.rubric_repo.create(**data)

    def create_doc_from_upload(
        self,
        *,
        filename: str | None,
        raw_bytes: bytes,
        task_type: RubricTaskType = "both",
        doc_type: RubricDocType = "guideline",
        title: str | None = None,
    ) -> RubricDoc:
        safe_name = Path(filename or "rubric.txt")
        if safe_name.suffix.lower() not in ALLOWED_RUBRIC_EXTENSIONS:
            raise AppException(message="Only .txt and .md rubric files are supported.")
        if len(raw_bytes) > MAX_RUBRIC_UPLOAD_BYTES:
            raise AppException(message="Uploaded rubric file must be 100 KB or smaller.")

        try:
            decoded = raw_bytes.decode("utf-8").strip()
        except UnicodeDecodeError as exc:
            raise AppException(message="Uploaded rubric file must be valid UTF-8 text.") from exc

        if len(decoded) < 10:
            raise AppException(message="Rubric document content must be at least 10 characters.")
        if len(decoded) > MAX_RUBRIC_CONTEXT_CHARS:
            raise AppException(
                message=f"Rubric content cannot exceed {MAX_RUBRIC_CONTEXT_CHARS} characters."
            )

        resolved_title = (title or safe_name.stem.replace("-", " ").replace("_", " ")).strip()
        return self.rubric_repo.create(
            title=resolved_title[:255] or "Uploaded Rubric",
            task_type=task_type,
            doc_type=doc_type,
            content=decoded,
            is_active=True,
        )

    def list_docs(self, task_type: str | None = None) -> list[RubricDoc]:
        return self.rubric_repo.list_all(task_type=task_type)

    def get_doc(self, doc_id: uuid.UUID) -> RubricDoc:
        doc = self.rubric_repo.get_by_id(doc_id)
        if not doc:
            raise ResourceNotFoundError(message=f"Rubric document '{doc_id}' not found.")
        return doc

    def update_doc(self, doc_id: uuid.UUID, doc_in: RubricDocUpdate) -> RubricDoc:
        data = doc_in.model_dump(exclude_unset=True)
        if isinstance(data.get("title"), str):
            data["title"] = data["title"].strip()
        if isinstance(data.get("content"), str):
            data["content"] = data["content"].strip()
        return self.rubric_repo.update(doc_id, **data)

    def delete_doc(self, doc_id: uuid.UUID) -> bool:
        return self.rubric_repo.delete(doc_id)

    def seed_default_rubrics(self) -> list[RubricDoc]:
        """Idempotently seeds default IELTS Task 1 & Task 2 descriptors into rubric_documents."""
        created_docs: list[RubricDoc] = []
        for filename, title, task_type, doc_type in DEFAULT_RUBRIC_SEED_SPECS:
            if self.rubric_repo.get_by_title(title) is not None:
                continue
            file_path = DEFAULT_RUBRICS_DIR / filename
            if not file_path.is_file():
                continue
            content = file_path.read_text(encoding="utf-8").strip()
            if content:
                created_docs.append(
                    self.rubric_repo.create(
                        title=title,
                        task_type=task_type,
                        doc_type=doc_type,
                        content=content[:MAX_RUBRIC_CONTEXT_CHARS],
                        is_active=True,
                    )
                )
        return created_docs

    def build_rubric_context(
        self,
        task_type: Literal["task1", "task2"],
        *,
        max_chars: int = MAX_RUBRIC_CONTEXT_CHARS,
    ) -> str:
        """Builds bounded active rubric text for Gemini system_instruction with disk fallback."""
        active_docs = self.rubric_repo.get_active_for_task(task_type)
        if not active_docs:
            return _load_fallback_rubrics_from_disk(task_type)[:max_chars]

        chunks: list[str] = []
        used = 0
        for doc in active_docs:
            section = f"### {doc.title} ({doc.doc_type})\n{doc.content.strip()}"
            if used + len(section) > max_chars:
                remaining = max_chars - used
                if remaining > 120:
                    chunks.append(section[:remaining])
                break
            chunks.append(section)
            used += len(section) + 2

        return "\n\n".join(chunks)
