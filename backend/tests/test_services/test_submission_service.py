# tests/test_services/test_submission_service.py
import uuid

import pytest
from sqlalchemy.orm import Session

from core.exceptions import ResourceNotFoundError
from db.models.submission import Submission
from db.models.test import SkillType
from db.models.user import User
from repo.test_repo import TestRepo
from schemas.submission_schemas import SubmissionCreate
from services.submission_service import SubmissionService


def test_create_submission_with_auto_grading(db_session: Session, mock_user: User) -> None:
    """Tests submitting single-passage drill answers: raw score is graded, band stays None."""
    test_repo = TestRepo(db_session)
    test_obj = test_repo.create(
        title="Graded Reading Drill",
        skill_type=SkillType.READING,
        content={"questions": [{"id": "q1", "correct_answer": "True"}]},
    )

    service = SubmissionService(db_session)
    payload = SubmissionCreate(test_id=test_obj.id, user_answers={"q1": "True"})
    submission = service.create_submission(mock_user.id, payload)

    assert submission.id is not None
    assert submission.raw_score == 1.0
    assert submission.achieved_band is None


def test_create_submission_full_test_calculates_band(db_session: Session, mock_user: User) -> None:
    """Tests submitting a full 40-question Reading test produces an IELTS band score."""
    questions = [{"id": f"q{i}", "correct_answer": "A"} for i in range(1, 41)]
    user_answers = {f"q{i}": "A" for i in range(1, 41)}

    test_repo = TestRepo(db_session)
    test_obj = test_repo.create(
        title="Full 40-Question Reading Test",
        skill_type=SkillType.READING,
        content={"questions": questions},
    )

    service = SubmissionService(db_session)
    payload = SubmissionCreate(test_id=test_obj.id, user_answers=user_answers)
    submission = service.create_submission(mock_user.id, payload)

    assert submission.raw_score == 40.0
    assert submission.achieved_band == 9.0


def test_create_submission_unpublished_test_raises_not_found(
    db_session: Session, mock_user: User
) -> None:
    """Rejects submissions targeting unpublished tests with ResourceNotFoundError."""
    test_repo = TestRepo(db_session)
    draft_test = test_repo.create(
        slug="unpublished-draft-service",
        title="Unpublished Draft",
        skill_type=SkillType.READING,
        is_published=False,
        content={"questions": [{"id": "q1", "correct_answer": "A"}]},
    )

    service = SubmissionService(db_session)
    payload = SubmissionCreate(test_id=draft_test.id, user_answers={"q1": "A"})

    with pytest.raises(ResourceNotFoundError):
        service.create_submission(mock_user.id, payload)


def test_get_submission_not_found(db_session: Session, mock_user: User) -> None:
    """Tests that retrieving a non-existent submission raises ResourceNotFoundError."""
    service = SubmissionService(db_session)
    with pytest.raises(ResourceNotFoundError):
        service.get_submission_for_user(uuid.uuid4(), mock_user.id)


def test_get_and_delete_submission_other_user_raises_not_found(
    db_session: Session, mock_submission: Submission
) -> None:
    """Prevents reading or deleting another user's submission at the service layer."""
    other_user = User(email="other_service_user@example.com")
    db_session.add(other_user)
    db_session.commit()
    db_session.refresh(other_user)

    service = SubmissionService(db_session)

    with pytest.raises(ResourceNotFoundError):
        service.get_submission_for_user(mock_submission.id, other_user.id)

    with pytest.raises(ResourceNotFoundError):
        service.delete_submission_for_user(mock_submission.id, other_user.id)

    # Original owner still sees the submission intact
    owned = service.get_submission_for_user(mock_submission.id, mock_submission.user_id)
    assert owned.id == mock_submission.id
