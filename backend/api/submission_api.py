# api/submission_api.py
import base64
import logging
import uuid

import redis
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from kombu.exceptions import KombuError
from sqlalchemy.orm import Session

from api.deps import get_current_user
from core.config import settings
from core.rate_limiter import RateLimiter
from core.redis import get_redis_client, is_redis_configured
from db.models.user import User
from db.session import get_db
from schemas.submission_schemas import (
    BestScoreSummary,
    DashboardSubmissionsResponse,
    SubmissionCreate,
    SubmissionDetailResponse,
    SubmissionResponse,
)
from schemas.writing_schemas import WritingSubmissionAcceptedResponse, WritingSubmissionCreate
from services.submission_service import SubmissionService
from workers.tasks import grade_writing_submission, run_writing_grading_in_background

router = APIRouter()
logger = logging.getLogger(__name__)
WRITING_IMAGE_TTL_SECONDS = 900


def _enqueue_writing_via_redis(
    *,
    service: SubmissionService,
    submission_id: uuid.UUID,
    normalized_image: bytes | None,
) -> None:
    image_key: str | None = None
    redis_db = get_redis_client()
    try:
        if normalized_image is not None:
            image_key = f"writing_img:{submission_id}"
            encoded = base64.b64encode(normalized_image).decode("ascii")
            redis_db.set(image_key, encoded, ex=WRITING_IMAGE_TTL_SECONDS)

        grade_writing_submission.delay(str(submission_id), image_key)
    except (redis.RedisError, KombuError, OSError) as exc:
        logger.warning("Failed to enqueue writing grading task: %s", exc)
        if image_key is not None:
            try:
                redis_db.delete(image_key)
            except redis.RedisError:
                pass
        service.mark_submission_failed(
            submission_id,
            "Grading queue is temporarily unavailable. Please try again.",
        )
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Writing grading queue is temporarily unavailable. Please retry shortly.",
        ) from exc


@router.post(
    "/",
    response_model=SubmissionDetailResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(RateLimiter(requests_limit=20, window_seconds=60))],
)
def create_submission(
    submission_in: SubmissionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Grades student answers automatically and persists the submission with review items."""
    service = SubmissionService(db)
    return service.create_submission_detail(user_id=current_user.id, submission_info=submission_in)


@router.post(
    "/writing",
    response_model=WritingSubmissionAcceptedResponse,
    status_code=status.HTTP_202_ACCEPTED,
    dependencies=[Depends(RateLimiter(requests_limit=5, window_seconds=60))],
)
def submit_writing_for_grading(
    writing_in: WritingSubmissionCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> WritingSubmissionAcceptedResponse:
    """Queues an IELTS Writing essay (+ optional Task 1 image) for async AI grading."""
    service = SubmissionService(db)
    submission, normalized_image = service.create_writing_submission(
        user_id=current_user.id,
        payload=writing_in,
    )

    if settings.USE_CELERY and is_redis_configured():
        _enqueue_writing_via_redis(
            service=service,
            submission_id=submission.id,
            normalized_image=normalized_image,
        )
    else:
        background_tasks.add_task(
            run_writing_grading_in_background,
            submission.id,
            normalized_image,
        )

    return WritingSubmissionAcceptedResponse(
        submission_id=submission.id,
        status="pending",
    )


@router.get("/me", response_model=list[SubmissionResponse])
def get_my_submissions(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=100, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Returns paginated submissions belonging to the authenticated user."""
    service = SubmissionService(db)
    return service.get_user_submissions(user_id=current_user.id, skip=skip, limit=limit)


@router.get("/me/best-scores", response_model=dict[uuid.UUID, BestScoreSummary])
def get_my_best_scores(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Returns best band and raw score per test_id for the authenticated user."""
    service = SubmissionService(db)
    return service.get_best_scores_for_user(user_id=current_user.id)


@router.get("/me/dashboard", response_model=DashboardSubmissionsResponse)
def get_my_dashboard_submissions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Returns submission history with test metadata plus Reading & Listening error tracking."""
    service = SubmissionService(db)
    return service.get_dashboard_data(user_id=current_user.id)


@router.get("/{submission_id}", response_model=SubmissionDetailResponse)
def get_submission_by_id(
    submission_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Returns details and review items for a submission owned by the authenticated user."""
    service = SubmissionService(db)
    return service.get_submission_detail_for_user(submission_id, current_user.id)


@router.delete("/{submission_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_submission(
    submission_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Deletes a specific submission owned by the authenticated user."""
    service = SubmissionService(db)
    service.delete_submission_for_user(submission_id, current_user.id)
    return None
