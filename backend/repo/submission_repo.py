# repo/submission_repo.py
import uuid
from collections.abc import Sequence

from sqlalchemy import Row, func, select
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from core.exceptions import DatabaseValidationError, ResourceNotFoundError
from db.models.submission import Submission
from db.models.test import SkillType, Test


class SubmissionRepo:
    def __init__(self, db: Session):
        self.db = db

    def create(self, **kwargs) -> Submission:
        """Stores a test submission in the database."""
        try:
            submission = Submission(**kwargs)
            self.db.add(submission)
            self.db.commit()
            self.db.refresh(submission)
            return submission
        except IntegrityError as e:
            self.db.rollback()
            raise DatabaseValidationError(
                message="Invalid user_id or test_id foreign key reference."
            ) from e
        except SQLAlchemyError as e:
            self.db.rollback()
            raise DatabaseValidationError(message=f"Failed to create submission: {e!s}") from e

    def get_by_id(self, submission_id: uuid.UUID) -> Submission | None:
        """Retrieves a submission by its unique ID."""
        return self.db.query(Submission).filter(Submission.id == submission_id).first()

    def get_by_user_id(
        self, user_id: uuid.UUID, skip: int = 0, limit: int = 100
    ) -> list[Submission]:
        """Retrieves all submissions made by a specific user ordered by submission time."""
        return (
            self.db.query(Submission)
            .filter(Submission.user_id == user_id)
            .order_by(Submission.submitted_at.desc())
            .offset(skip)
            .limit(limit)
            .all()
        )

    def get_best_scores_by_user_id(
        self, user_id: uuid.UUID
    ) -> dict[uuid.UUID, tuple[float | None, float | None]]:
        """Aggregates max achieved_band and max raw_score per test_id for a user."""
        stmt = (
            select(
                Submission.test_id,
                func.max(Submission.achieved_band),
                func.max(Submission.raw_score),
            )
            .where(Submission.user_id == user_id)
            .group_by(Submission.test_id)
        )
        rows = self.db.execute(stmt).all()
        return {row[0]: (row[1], row[2]) for row in rows}

    def get_dashboard_rows(
        self, user_id: uuid.UUID, limit: int = 200
    ) -> Sequence[Row[tuple[Submission, str, SkillType, str | None]]]:
        """Fetches submissions joined with lightweight Test metadata (omitting Test.content)."""
        stmt = (
            select(Submission, Test.title, Test.skill_type, Test.category)
            .join(Test, Submission.test_id == Test.id)
            .where(Submission.user_id == user_id)
            .order_by(Submission.submitted_at.desc())
            .limit(limit)
        )
        return self.db.execute(stmt).all()

    def get_by_test_id(
        self, test_id: uuid.UUID, skip: int = 0, limit: int = 100
    ) -> list[Submission]:
        """Retrieves all submissions associated with a specific test."""
        return (
            self.db.query(Submission)
            .filter(Submission.test_id == test_id)
            .offset(skip)
            .limit(limit)
            .all()
        )

    def delete(self, submission_id: uuid.UUID) -> bool:
        """Deletes a submission record."""
        submission = self.get_by_id(submission_id)
        if not submission:
            raise ResourceNotFoundError(message=f"Submission with ID '{submission_id}' not found.")

        try:
            self.db.delete(submission)
            self.db.commit()
            return True
        except SQLAlchemyError as e:
            self.db.rollback()
            raise DatabaseValidationError(message=f"Failed to delete submission: {e!s}") from e
