import logging

from db.models.submission import Submission
from db.models.test import Test
from db.models.user import User

logger = logging.getLogger(__name__)


def test_submission_creation(mock_submission: Submission, mock_user: User, mock_test: Test) -> None:
    """
    Verifies that a Submission links User and Test, stores JSON answers,
    and declares expected query indexes matching Alembic migration c84f4b26664d.
    """
    assert mock_submission.id is not None
    assert mock_submission.user_id == mock_user.id
    assert mock_submission.test_id == mock_test.id
    assert mock_submission.user_answers["q1"] == "Climate change"
    assert mock_submission.raw_score == 35.0
    assert mock_submission.achieved_band == 8.0

    index_names = {idx.name for idx in Submission.__table__.indexes}
    assert {"ix_submissions_test_id", "ix_submissions_user_id_submitted_at"}.issubset(index_names)
    logging.info("Submission created at: %s", mock_submission.submitted_at)
