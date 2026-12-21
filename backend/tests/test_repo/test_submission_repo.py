# tests/test_repo/test_submission_repo.py
import uuid

import pytest
from sqlalchemy.orm import Session

from core.exceptions import DatabaseValidationError, ResourceNotFoundError
from db.models.submission import Submission
from db.models.test import SkillType, Test
from db.models.user import User
from repo.submission_repo import SubmissionRepo
from repo.test_repo import TestRepo


def test_create_submission_success(db_session: Session, mock_user: User, mock_test: Test) -> None:
    """Tests saving a test submission linked to existing user and test models."""
    repo = SubmissionRepo(db_session)
    submission = repo.create(
        user_id=mock_user.id, test_id=mock_test.id, user_answers={"q1": "True", "q2": "False"}
    )

    assert submission.id is not None
    assert submission.user_id == mock_user.id
    assert submission.test_id == mock_test.id


def test_create_submission_foreign_key_violation(db_session: Session) -> None:
    """Tests creating a submission with non-existent user and test UUIDs."""
    repo = SubmissionRepo(db_session)

    with pytest.raises(DatabaseValidationError):
        repo.create(user_id=uuid.uuid4(), test_id=uuid.uuid4(), user_answers={"q1": "A"})


def test_get_submissions_by_user_id(db_session: Session, mock_submission: Submission) -> None:
    """Tests retrieving submissions associated with a specific user ID."""
    repo = SubmissionRepo(db_session)

    results = repo.get_by_user_id(mock_submission.user_id)
    assert len(results) >= 1
    assert results[0].id == mock_submission.id


def test_get_dashboard_rows_and_distinct_contents(
    db_session: Session, mock_submission: Submission, mock_test: Test
) -> None:
    """Tests lightweight dashboard rows and once-per-test content fetching."""
    sub_repo = SubmissionRepo(db_session)
    test_repo = TestRepo(db_session)

    rows = sub_repo.get_dashboard_rows(mock_submission.user_id)
    assert len(rows) >= 1
    sub, title, skill_type, category = rows[0]
    assert sub.id == mock_submission.id
    assert title == mock_test.title
    assert skill_type == SkillType.READING
    assert category == mock_test.category

    assert test_repo.get_contents_by_ids(set()) == {}
    contents = test_repo.get_contents_by_ids({mock_test.id})
    assert contents == {mock_test.id: mock_test.content}


def test_delete_submission_not_found(db_session: Session) -> None:
    """Tests deleting a non-existent submission raises ResourceNotFoundError."""
    repo = SubmissionRepo(db_session)

    with pytest.raises(ResourceNotFoundError):
        repo.delete(uuid.uuid4())
