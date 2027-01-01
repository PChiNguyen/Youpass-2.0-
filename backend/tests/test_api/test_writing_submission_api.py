import base64
import io
import uuid
from unittest.mock import MagicMock, patch

import pytest
import redis
from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy.orm import Session

from core.config import settings
from db.models.submission import Submission
from db.models.test import SkillType
from db.models.user import User
from repo.test_repo import TestRepo
from schemas.ai_schemas import WritingCriterionScore, WritingFeedbackSchema
from workers.tasks import process_writing_submission


def _make_base64_png() -> str:
    img = Image.new("RGB", (600, 400), color=(20, 120, 220))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    encoded = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/png;base64,{encoded}"


def _sample_essay(word_count: int = 25) -> str:
    return " ".join(["renewable"] * word_count)


def test_submit_writing_queues_task1_with_image_and_polls_result(
    client: TestClient,
    db_session: Session,
    user_token: str,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """When USE_CELERY=True and REDIS_URL is set, stores WebP in Redis, queues Celery, and polls."""
    monkeypatch.setattr(settings, "USE_CELERY", True)
    writing_test = TestRepo(db_session).create(
        slug="writing-api-task1",
        title="Task 1 Chart Drill",
        skill_type=SkillType.WRITING,
        category="Task 1",
        content={"passage": {"title": "Chart", "paragraphs": ["Describe the chart."]}},
    )
    fake_redis = MagicMock()
    headers = {"Authorization": f"Bearer {user_token}"}

    with (
        patch("api.submission_api.is_redis_configured", return_value=True),
        patch("api.submission_api.get_redis_client", return_value=fake_redis),
        patch("api.submission_api.grade_writing_submission.delay") as mock_delay,
    ):
        res = client.post(
            "/api/submissions/writing",
            headers=headers,
            json={
                "test_id": str(writing_test.id),
                "task_type": "task1",
                "prompt": "Summarize renewable electricity share from 2000 to 2020.",
                "essay": _sample_essay(25),
                "target_band": 7.0,
                "image_base64": _make_base64_png(),
            },
        )

    assert res.status_code == 202, res.text
    body = res.json()
    assert body["status"] == "pending"
    submission_id = body["submission_id"]

    expected_key = f"writing_img:{submission_id}"
    fake_redis.set.assert_called_once()
    assert fake_redis.set.call_args.args[0] == expected_key
    mock_delay.assert_called_once_with(submission_id, expected_key)

    poll_res = client.get(f"/api/submissions/{submission_id}", headers=headers)
    assert poll_res.status_code == 200
    assert poll_res.json()["status"] == "pending"


def test_submit_writing_background_fallback_when_celery_disabled(
    client: TestClient,
    db_session: Session,
    user_token: str,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """When USE_CELERY=False (even if REDIS_URL is set for RateLimiter), uses BackgroundTasks."""
    monkeypatch.setattr(settings, "USE_CELERY", False)
    writing_test = TestRepo(db_session).create(
        slug="writing-api-bg-fallback",
        title="Task 2 Local Fallback",
        skill_type=SkillType.WRITING,
        category="Task 2",
        content={"passage": {"title": "Cities", "paragraphs": ["Discuss remote work."]}},
    )
    headers = {"Authorization": f"Bearer {user_token}"}

    with (
        patch("api.submission_api.is_redis_configured", return_value=True),
        patch("api.submission_api.grade_writing_submission.delay") as mock_delay,
        patch("api.submission_api.run_writing_grading_in_background") as mock_bg_runner,
    ):
        res = client.post(
            "/api/submissions/writing",
            headers=headers,
            json={
                "test_id": str(writing_test.id),
                "task_type": "task2",
                "prompt": "Discuss the advantages and disadvantages of remote work.",
                "essay": _sample_essay(25),
            },
        )

    assert res.status_code == 202, res.text
    submission_id = uuid.UUID(res.json()["submission_id"])
    mock_delay.assert_not_called()
    mock_bg_runner.assert_called_once_with(submission_id, None)


def test_submit_writing_rejects_image_on_task2_and_handles_redis_down(
    client: TestClient,
    db_session: Session,
    user_token: str,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Rejects Task 2 images cleanly (400) and returns 503 if Celery+Redis broker fails."""
    monkeypatch.setattr(settings, "USE_CELERY", True)
    writing_test = TestRepo(db_session).create(
        slug="writing-api-task2",
        title="Task 2 Essay Drill",
        skill_type=SkillType.WRITING,
        category="Task 2",
        content={"passage": {"title": "Cities", "paragraphs": ["Discuss remote work."]}},
    )
    headers = {"Authorization": f"Bearer {user_token}"}

    bad_res = client.post(
        "/api/submissions/writing",
        headers=headers,
        json={
            "test_id": str(writing_test.id),
            "task_type": "task2",
            "prompt": "Discuss remote work advantages and disadvantages.",
            "essay": _sample_essay(25),
            "image_base64": _make_base64_png(),
        },
    )
    assert bad_res.status_code == 400

    with (
        patch("api.submission_api.is_redis_configured", return_value=True),
        patch(
            "api.submission_api.grade_writing_submission.delay",
            side_effect=redis.ConnectionError("Redis offline"),
        ),
    ):
        down_res = client.post(
            "/api/submissions/writing",
            headers=headers,
            json={
                "test_id": str(writing_test.id),
                "task_type": "task2",
                "prompt": "Discuss remote work advantages and disadvantages.",
                "essay": _sample_essay(25),
            },
        )
    assert down_res.status_code == 503


def test_process_writing_submission_worker_completes_and_cleans_redis(
    db_session: Session,
    mock_user: User,
) -> None:
    """Worker loads Redis image, calls AIService, stores feedback, and deletes temp Redis key."""
    writing_test = TestRepo(db_session).create(
        slug="writing-worker-unit",
        title="Worker Test",
        skill_type=SkillType.WRITING,
        category="Task 1",
        content={"questions": []},
    )
    sub = Submission(
        user_id=mock_user.id,
        test_id=writing_test.id,
        user_answers={
            "task_type": "task1",
            "prompt": "Describe the chart.",
            "essay": _sample_essay(25),
            "target_band": 7.0,
        },
        status="pending",
    )
    db_session.add(sub)
    db_session.commit()
    db_session.refresh(sub)

    fake_redis = MagicMock()
    fake_redis.get.return_value = base64.b64encode(b"webp-bytes").decode("ascii")

    mock_ai = MagicMock()
    mock_ai.grade_writing.return_value = WritingFeedbackSchema(
        overall_band=7.0,
        task_type="task1",
        summary="Strong overview and accurate comparisons.",
        criteria=[
            WritingCriterionScore(
                criterion="task_response",
                label="Task Achievement",
                band=7.0,
                feedback="Clear overview.",
            ),
            WritingCriterionScore(
                criterion="coherence_cohesion",
                label="Coherence and Cohesion",
                band=7.0,
                feedback="Well organized.",
            ),
            WritingCriterionScore(
                criterion="lexical_resource",
                label="Lexical Resource",
                band=7.0,
                feedback="Good range.",
            ),
            WritingCriterionScore(
                criterion="grammatical_range_accuracy",
                label="Grammatical Range and Accuracy",
                band=7.0,
                feedback="Accurate structures.",
            ),
        ],
        strengths=["Clear trend summary"],
        improvements=["Add more precise figures"],
        corrections=[],
        chart_overview="Line chart showing steady upward trend.",
    )

    result = process_writing_submission(
        db_session,
        uuid.UUID(str(sub.id)),
        image_redis_key=f"writing_img:{sub.id}",
        redis_client=fake_redis,
        ai_service=mock_ai,
    )

    assert result == "completed"
    db_session.refresh(sub)
    assert sub.status == "completed"
    assert sub.achieved_band == 7.0
    assert sub.ai_feedback is not None
    assert sub.ai_feedback["overall_band"] == 7.0
    fake_redis.delete.assert_called_once_with(f"writing_img:{sub.id}")
