import pytest
from fastapi import HTTPException
from jose import jwt
from sqlalchemy.orm import Session

from api.deps import get_current_user, require_admin
from core.config import settings
from core.security import create_access_token
from db.models.user import User


def test_get_current_user_valid(db_session: Session, mock_user: User) -> None:
    """1. Test retrieving current user with a valid JWT token."""
    token = create_access_token(subject=mock_user.id)

    user = get_current_user(db=db_session, token=token)

    assert user.id == mock_user.id
    assert user.email == mock_user.email


def test_get_current_user_not_found(db_session: Session) -> None:
    """2. Test valid token pointing to a non-existent user ID in DB."""
    fake_token = create_access_token(subject="00000000-0000-0000-0000-000000000000")

    with pytest.raises(HTTPException) as exc_info:
        get_current_user(db=db_session, token=fake_token)

    assert exc_info.value.status_code == 404
    assert exc_info.value.detail == "User not found"


def test_get_current_user_invalid_token(db_session: Session) -> None:
    """3. Test passing a garbage/malformed token."""
    invalid_token = "invalid.token.string"

    with pytest.raises(HTTPException) as exc_info:
        get_current_user(db=db_session, token=invalid_token)

    assert exc_info.value.status_code == 401
    assert "Could not validate credentials" in exc_info.value.detail


def test_get_current_user_missing_sub(db_session: Session) -> None:
    """4. Test token missing the required 'sub' (subject/user_id) claim."""
    token_without_sub = jwt.encode(
        {"exp": 9999999999}, settings.SECRET_KEY, algorithm=settings.ALGORITHM
    )

    with pytest.raises(HTTPException) as exc_info:
        get_current_user(db=db_session, token=token_without_sub)

    assert exc_info.value.status_code == 401
    assert "Could not validate credentials" in exc_info.value.detail


def test_get_current_user_malformed_uuid_sub(db_session: Session) -> None:
    """5. Test token with non-UUID 'sub' claim returns 401 instead of 500."""
    bad_sub_token = create_access_token(subject="not-a-valid-uuid")

    with pytest.raises(HTTPException) as exc_info:
        get_current_user(db=db_session, token=bad_sub_token)

    assert exc_info.value.status_code == 401
    assert "Could not validate credentials" in exc_info.value.detail


def test_require_admin_rejects_student(mock_user: User) -> None:
    """6. Student role is rejected with 403 Forbidden."""
    with pytest.raises(HTTPException) as exc_info:
        require_admin(current_user=mock_user)

    assert exc_info.value.status_code == 403
    assert exc_info.value.detail == "Admin privileges required"


def test_require_admin_allows_admin(db_session: Session) -> None:
    """7. Admin role passes require_admin dependency."""
    admin_user = User(email="admin_deps@example.com", role="admin")
    db_session.add(admin_user)
    db_session.commit()
    db_session.refresh(admin_user)

    resolved = require_admin(current_user=admin_user)
    assert resolved.id == admin_user.id
    assert resolved.role == "admin"
