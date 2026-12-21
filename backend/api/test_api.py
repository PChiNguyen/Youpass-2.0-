# api/test_api.py
import uuid
from typing import Literal

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from api.deps import get_optional_current_user, require_admin
from db.models.test import SkillType
from db.models.user import User
from db.session import get_db
from schemas.test_schemas import (
    PaginatedTestSummaryResponse,
    TestCreate,
    TestPublicResponse,
    TestResponse,
    TestUpdate,
)
from services.test_service import TestService

router = APIRouter()


@router.post("/", response_model=TestResponse, status_code=status.HTTP_201_CREATED)
def create_test(
    test_in: TestCreate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_admin),
):
    """Create a new IELTS test (admin only)."""
    service = TestService(db)
    return service.create_test(test_in)


@router.get("/", response_model=PaginatedTestSummaryResponse)
def get_all_tests(
    skill_type: SkillType | None = None,
    category: str | None = None,
    q: str | None = None,
    completion_status: Literal["completed", "uncompleted"] | None = None,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_current_user),
):
    """List published test summaries with server-side filtering, completion status, and pagination."""
    service = TestService(db)
    return service.list_test_summaries(
        skill_type=skill_type,
        category=category,
        search=q,
        user_id=current_user.id if current_user else None,
        completion_status=completion_status,
        skip=skip,
        limit=limit,
    )


@router.get("/{test_id}", response_model=TestPublicResponse)
def get_test_by_id(test_id: uuid.UUID, db: Session = Depends(get_db)):
    """Retrieve published test detail without exposing correct_answer keys."""
    service = TestService(db)
    return service.get_test_by_id(test_id, published_only=True)


@router.patch("/{test_id}", response_model=TestResponse)
def update_test(
    test_id: uuid.UUID,
    test_in: TestUpdate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_admin),
):
    """Update test metadata or content (admin only)."""
    service = TestService(db)
    return service.update_test(test_id, test_in)


@router.delete("/{test_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_test(
    test_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_admin),
):
    """Delete a test by ID (admin only)."""
    service = TestService(db)
    service.delete_test(test_id)
    return None
