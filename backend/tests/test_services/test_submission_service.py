# tests/test_services/test_submission_service.py
import uuid

import pytest
from sqlalchemy.orm import Session

from core.exceptions import ResourceNotFoundError
from db.models.test import SkillType
from db.models.user import User
from repo.test_repo import TestRepo
from schemas.submission_schemas import SubmissionCreate
from services.submission_service import SubmissionService


def test_create_submission_with_auto_grading(db_session: Session, mock_user: User):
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


def test_create_submission_full_test_calculates_band(db_session: Session, mock_user: User):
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


def test_get_submission_not_found(db_session: Session):
    """Tests that retrieving a non-existent submission raises ResourceNotFoundError."""
    service = SubmissionService(db_session)
    with pytest.raises(ResourceNotFoundError):
        service.get_submission_by_id(uuid.uuid4())
