# services/test_service.py
import re
import uuid
from typing import Literal

from sqlalchemy.orm import Session

from core.exceptions import ResourceNotFoundError
from db.models.test import SkillType, Test
from repo.test_repo import TestRepo
from schemas.test_schemas import (
    PaginatedTestSummaryResponse,
    TestCreate,
    TestMetaSchema,
    TestSummaryResponse,
    TestUpdate,
)


def _build_default_slug(title: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")[:80] or "test"
    return f"{base}-{uuid.uuid4().hex[:6]}"


class TestService:
    __test__ = False

    def __init__(self, db_session: Session):
        self.test_repo = TestRepo(db_session)

    def create_test(self, test_info: TestCreate) -> Test:
        """Creates a new IELTS exam test record."""
        test_data = test_info.model_dump(exclude_unset=True)
        if not test_data.get("slug"):
            test_data["slug"] = _build_default_slug(test_info.title)
        return self.test_repo.create(**test_data)

    def get_test_by_id(self, test_id: uuid.UUID, *, published_only: bool = False) -> Test:
        """
        Retrieves a single test by its ID or raises ResourceNotFoundError if missing
        (or unpublished when published_only=True).
        """
        test = self.test_repo.get_by_id(test_id)
        if not test or (published_only and not test.is_published):
            raise ResourceNotFoundError(message=f"Test with ID '{test_id}' not found.")
        return test

    def get_all_tests(
        self, skill_type: SkillType | None = None, skip: int = 0, limit: int = 100
    ) -> list[Test]:
        """Retrieves a paginated list of tests, optionally filtered by skill type."""
        return self.test_repo.get_all(skill_type=skill_type, skip=skip, limit=limit)

    def list_test_summaries(
        self,
        skill_type: SkillType | None = None,
        category: str | None = None,
        search: str | None = None,
        is_published: bool | None = True,
        user_id: uuid.UUID | None = None,
        completion_status: Literal["completed", "uncompleted"] | None = None,
        skip: int = 0,
        limit: int = 20,
    ) -> PaginatedTestSummaryResponse:
        """Returns lightweight catalog summaries plus total count for pagination."""
        tests, total = self.test_repo.list_paginated(
            skill_type=skill_type,
            category=category,
            search=search,
            is_published=is_published,
            user_id=user_id,
            completion_status=completion_status,
            skip=skip,
            limit=limit,
        )

        items: list[TestSummaryResponse] = []
        for test in tests:
            content = test.content if isinstance(test.content, dict) else {}
            raw_meta = content.get("meta")
            meta = TestMetaSchema.model_validate(raw_meta) if isinstance(raw_meta, dict) else None
            questions = content.get("questions")
            question_count = len(questions) if isinstance(questions, list) else 0

            items.append(
                TestSummaryResponse(
                    id=test.id,
                    slug=test.slug,
                    title=test.title,
                    skill_type=test.skill_type,
                    category=test.category,
                    is_published=test.is_published,
                    created_at=test.created_at,
                    meta=meta,
                    question_count=question_count,
                )
            )

        return PaginatedTestSummaryResponse(
            items=items,
            total=total,
            skip=skip,
            limit=limit,
        )

    def update_test(self, test_id: uuid.UUID, test_info: TestUpdate) -> Test:
        """Updates test details after verifying that the test exists."""
        self.get_test_by_id(test_id)

        test_data = test_info.model_dump(exclude_unset=True)
        return self.test_repo.update(test_id, **test_data)

    def delete_test(self, test_id: uuid.UUID) -> bool:
        """Deletes a test record after verifying its existence."""
        self.get_test_by_id(test_id)
        return self.test_repo.delete(test_id)
