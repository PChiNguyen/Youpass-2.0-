# api/submission_api.py
import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from api.deps import get_current_user
from core.rate_limiter import RateLimiter
from db.models.user import User
from db.session import get_db
from schemas.submission_schemas import (
    BestScoreSummary,
    DashboardSubmissionsResponse,
    SubmissionCreate,
    SubmissionDetailResponse,
    SubmissionResponse,
)
from services.submission_service import SubmissionService

router = APIRouter()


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
