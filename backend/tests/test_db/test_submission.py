import logging

from db.models.rubric_doc import RubricDoc
from db.models.submission import Submission
from db.models.test import Test
from db.models.user import User

logger = logging.getLogger(__name__)


def test_submission_creation(mock_submission: Submission, mock_user: User, mock_test: Test) -> None:
    """
    Verifies that a Submission links User and Test, defaults to completed status,
    and declares expected query indexes matching Alembic migration d4a91e8b3c12.
    """
    assert mock_submission.id is not None
    assert mock_submission.user_id == mock_user.id
    assert mock_submission.test_id == mock_test.id
    assert mock_submission.user_answers["q1"] == "Climate change"
    assert mock_submission.raw_score == 35.0
    assert mock_submission.achieved_band == 8.0
    assert mock_submission.status == "completed"
    assert mock_submission.ai_feedback is None

    index_names = {idx.name for idx in Submission.__table__.indexes}
    assert {
        "ix_submissions_test_id",
        "ix_submissions_user_id_submitted_at",
        "ix_submissions_status",
    }.issubset(index_names)
    logging.info("Submission created at: %s", mock_submission.submitted_at)


def test_rubric_doc_creation(mock_rubric_doc: RubricDoc) -> None:
    """Verifies RubricDoc persistence and default active status."""
    assert mock_rubric_doc.id is not None
    assert mock_rubric_doc.task_type == "task2"
    assert mock_rubric_doc.doc_type == "descriptor"
    assert mock_rubric_doc.is_active is True
