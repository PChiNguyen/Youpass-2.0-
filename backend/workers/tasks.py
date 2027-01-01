import base64
import logging
import uuid
from typing import Any, Literal

import redis
from sqlalchemy.orm import Session

from core.celery_app import celery_app
from core.config import settings
from core.exceptions import ThirdPartyServiceError
from core.redis import get_redis_client
from db.models.submission import Submission
from db.session import Sessionlocal
from services.ai_service import AIService
from services.rubric_service import RubricService

logger = logging.getLogger(__name__)


def _read_image_from_redis(
    image_redis_key: str | None,
    redis_client: redis.Redis | None,
) -> bytes | None:
    if not image_redis_key or redis_client is None:
        return None
    try:
        encoded = redis_client.get(image_redis_key)
        if isinstance(encoded, str) and encoded:
            return base64.b64decode(encoded)
    except (redis.RedisError, ValueError) as exc:
        logger.warning("Could not load writing image '%s' from Redis: %s", image_redis_key, exc)
    return None


def _delete_image_from_redis(
    image_redis_key: str | None,
    redis_client: redis.Redis | None,
) -> None:
    if not image_redis_key or redis_client is None:
        return
    try:
        redis_client.delete(image_redis_key)
    except redis.RedisError as exc:
        logger.warning("Could not delete writing image '%s' from Redis: %s", image_redis_key, exc)


def _mark_failed(db: Session, submission: Submission, message: str) -> None:
    submission.status = "failed"
    submission.ai_feedback = {"error": message}
    db.commit()


def _is_retryable_third_party_error(exc: ThirdPartyServiceError) -> bool:
    if isinstance(exc.payload, dict) and exc.payload.get("retryable") is False:
        return False
    return True


def _safe_ai_error_message(exc: ThirdPartyServiceError) -> str:
    if "missing" in exc.message.lower():
        return "Gemini API key is not configured on the server."
    if not _is_retryable_third_party_error(exc):
        return "AI provider rejected the request. Check GEMINI_API_KEY and GEMINI_MODELS."
    return "AI grading timed out or provider is temporarily busy. Please try again."


def process_writing_submission(
    db: Session,
    submission_id: uuid.UUID,
    *,
    image_redis_key: str | None = None,
    image_bytes: bytes | None = None,
    redis_client: redis.Redis | None = None,
    ai_service: AIService | None = None,
) -> str:
    """Grades a pending Writing submission synchronously; shared by Celery, BackgroundTasks, and tests."""
    submission = db.query(Submission).filter(Submission.id == submission_id).first()
    if not submission:
        logger.warning("Writing submission '%s' not found; skipping.", submission_id)
        return "missing"

    submission.status = "processing"
    db.commit()

    answers = submission.user_answers if isinstance(submission.user_answers, dict) else {}
    raw_task_type = answers.get("task_type")
    task_type: Literal["task1", "task2"] = "task1" if raw_task_type == "task1" else "task2"
    prompt = str(answers.get("prompt") or "")
    essay = str(answers.get("essay") or "")
    raw_target = answers.get("target_band")
    target_band = float(raw_target) if isinstance(raw_target, int | float) else None

    rubric_context = RubricService(db).build_rubric_context(task_type)
    resolved_image = (
        image_bytes
        if image_bytes is not None
        else _read_image_from_redis(image_redis_key, redis_client)
    )
    grader = ai_service or AIService(timeout_ms=settings.GEMINI_TIMEOUT_MS)

    feedback = grader.grade_writing(
        task_type=task_type,
        prompt=prompt,
        essay=essay,
        target_band=target_band,
        rubric_context=rubric_context,
        image_bytes=resolved_image,
        image_mime_type="image/webp",
    )

    submission.achieved_band = feedback.overall_band
    submission.ai_feedback = feedback.model_dump()
    submission.status = "completed"
    db.commit()
    _delete_image_from_redis(image_redis_key, redis_client)
    return "completed"


def run_writing_grading_in_background(
    submission_id: uuid.UUID,
    image_bytes: bytes | None = None,
    *,
    ai_service: AIService | None = None,
) -> None:
    """FastAPI BackgroundTasks fallback when REDIS_URL is not configured locally."""
    db = Sessionlocal()
    try:
        process_writing_submission(
            db,
            submission_id,
            image_bytes=image_bytes,
            ai_service=ai_service,
        )
    except ThirdPartyServiceError as exc:
        logger.warning("Background AI grading failed for '%s': %s", submission_id, exc.message)
        submission = db.query(Submission).filter(Submission.id == submission_id).first()
        if submission:
            _mark_failed(db, submission, _safe_ai_error_message(exc))
    except Exception:
        logger.exception("Unexpected error grading writing submission '%s'", submission_id)
        submission = db.query(Submission).filter(Submission.id == submission_id).first()
        if submission:
            _mark_failed(db, submission, "Unexpected error while grading your essay.")
    finally:
        db.close()


@celery_app.task(name="health_ping_task")
def health_ping_task() -> dict[str, str]:
    """Minimal worker health task."""
    return {"status": "ok"}


@celery_app.task(
    bind=True,
    name="grade_writing_submission",
    max_retries=1,
    soft_time_limit=120,
    time_limit=150,
)
def grade_writing_submission(
    self: Any,
    submission_id: str,
    image_redis_key: str | None = None,
) -> dict[str, str]:
    """Celery task that grades an IELTS Writing submission via Gemini Free Tier."""
    db = Sessionlocal()
    redis_client = get_redis_client()
    parsed_id = uuid.UUID(submission_id)

    try:
        result_status = process_writing_submission(
            db,
            parsed_id,
            image_redis_key=image_redis_key,
            redis_client=redis_client,
        )
        return {"submission_id": submission_id, "status": result_status}
    except ThirdPartyServiceError as exc:
        if _is_retryable_third_party_error(exc) and self.request.retries < self.max_retries:
            raise self.retry(exc=exc, countdown=4) from exc

        logger.warning("Celery AI grading failed for '%s': %s", submission_id, exc.message)
        submission = db.query(Submission).filter(Submission.id == parsed_id).first()
        if submission:
            _mark_failed(db, submission, _safe_ai_error_message(exc))
        _delete_image_from_redis(image_redis_key, redis_client)
        return {"submission_id": submission_id, "status": "failed"}
    except Exception as exc:
        logger.exception("Unexpected error grading writing submission '%s'", submission_id)
        submission = db.query(Submission).filter(Submission.id == parsed_id).first()
        if submission:
            _mark_failed(db, submission, "Unexpected error while grading your essay.")
        _delete_image_from_redis(image_redis_key, redis_client)
        raise exc
    finally:
        db.close()
