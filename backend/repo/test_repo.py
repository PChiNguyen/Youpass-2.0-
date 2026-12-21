# repo/test_repo.py
import uuid
from typing import Any, Literal

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from core.exceptions import ConflictError, DatabaseValidationError, ResourceNotFoundError
from db.models.submission import Submission
from db.models.test import SkillType, Test


class TestRepo:
    __test__ = False

    def __init__(self, db: Session):
        self.db = db

    def create(self, **kwargs) -> Test:
        """Creates a new exam test record."""
        try:
            test = Test(**kwargs)
            self.db.add(test)
            self.db.commit()
            self.db.refresh(test)
            return test
        except IntegrityError as e:
            self.db.rollback()
            raise ConflictError(message="A test with this slug already exists.") from e
        except SQLAlchemyError as e:
            self.db.rollback()
            raise DatabaseValidationError(message=f"Failed to create test: {e!s}") from e

    def get_by_id(self, test_id: uuid.UUID) -> Test | None:
        """Retrieves a single test by ID."""
        return self.db.query(Test).filter(Test.id == test_id).first()

    def get_contents_by_ids(self, test_ids: set[uuid.UUID]) -> dict[uuid.UUID, dict[str, Any]]:
        """Loads Test.content once per distinct test_id in a single query."""
        if not test_ids:
            return {}
        stmt = select(Test.id, Test.content).where(Test.id.in_(test_ids))
        rows = self.db.execute(stmt).all()
        return {row[0]: row[1] for row in rows if isinstance(row[1], dict)}

    def get_by_slug(self, slug: str) -> Test | None:
        """Retrieves a single test by its unique slug."""
        return self.db.query(Test).filter(Test.slug == slug).first()

    def get_all(
        self, skill_type: SkillType | None = None, skip: int = 0, limit: int = 100
    ) -> list[Test]:
        """Retrieves a paginated list of tests, optionally filtered by skill type."""
        query = self.db.query(Test)
        if skill_type:
            query = query.filter(Test.skill_type == skill_type)
        return query.offset(skip).limit(limit).all()

    def list_paginated(
        self,
        skill_type: SkillType | None = None,
        category: str | None = None,
        search: str | None = None,
        is_published: bool | None = True,
        user_id: uuid.UUID | None = None,
        completion_status: Literal["completed", "uncompleted"] | None = None,
        skip: int = 0,
        limit: int = 20,
    ) -> tuple[list[Test], int]:
        """Retrieves filtered, deterministically ordered tests plus total matching count."""
        if completion_status == "completed" and user_id is None:
            return [], 0

        query = self.db.query(Test)

        if skill_type is not None:
            query = query.filter(Test.skill_type == skill_type)
        if category:
            query = query.filter(Test.category == category)
        if is_published is not None:
            query = query.filter(Test.is_published == is_published)
        if search and search.strip():
            query = query.filter(Test.title.ilike(f"%{search.strip()}%"))

        if completion_status is not None and user_id is not None:
            completed_exists = (
                select(Submission.id)
                .where(Submission.test_id == Test.id, Submission.user_id == user_id)
                .exists()
            )
            query = query.filter(
                completed_exists if completion_status == "completed" else ~completed_exists
            )

        total = query.count()
        items = (
            query.order_by(Test.created_at.desc(), Test.id.asc()).offset(skip).limit(limit).all()
        )
        return items, total

    def update(self, test_id: uuid.UUID, **kwargs) -> Test:
        """Updates test details."""
        test = self.get_by_id(test_id)
        if not test:
            raise ResourceNotFoundError(message=f"Test with ID '{test_id}' not found.")

        for key, value in kwargs.items():
            if hasattr(test, key) and value is not None:
                setattr(test, key, value)

        try:
            self.db.commit()
            self.db.refresh(test)
            return test
        except IntegrityError as e:
            self.db.rollback()
            raise ConflictError(message="A test with this slug already exists.") from e
        except SQLAlchemyError as e:
            self.db.rollback()
            raise DatabaseValidationError(message=f"Failed to update test: {e!s}") from e

    def upsert_by_slug(self, slug: str, **kwargs) -> tuple[Test, bool]:
        """Creates a new test or updates an existing one matching `slug`. Returns (test, created)."""
        existing = self.get_by_slug(slug)
        if not existing:
            created_test = self.create(slug=slug, **kwargs)
            return created_test, True

        for key, value in kwargs.items():
            if hasattr(existing, key) and value is not None:
                setattr(existing, key, value)

        try:
            self.db.commit()
            self.db.refresh(existing)
            return existing, False
        except IntegrityError as e:
            self.db.rollback()
            raise ConflictError(message="A test with this slug already exists.") from e
        except SQLAlchemyError as e:
            self.db.rollback()
            raise DatabaseValidationError(message=f"Failed to upsert test '{slug}': {e!s}") from e

    def delete(self, test_id: uuid.UUID) -> bool:
        """Deletes a test record."""
        test = self.get_by_id(test_id)
        if not test:
            raise ResourceNotFoundError(message=f"Test with ID '{test_id}' not found.")

        try:
            self.db.delete(test)
            self.db.commit()
            return True
        except SQLAlchemyError as e:
            self.db.rollback()
            raise DatabaseValidationError(message=f"Failed to delete test: {e!s}") from e
