# tests/test_services/test_user_service.py
import uuid
from datetime import date

import pytest
from sqlalchemy.orm import Session

from core.exceptions import ConflictError, ResourceNotFoundError
from db.models.user import User
from schemas.user_schemas import UserRegister, UserUpdate
from services.user_service import UserService


def test_create_user_success(db_session: Session) -> None:
    """Tests successful user registration and password hashing."""
    service = UserService(db_session)
    payload = UserRegister(
        email="service_test@example.com", password="securepassword123", target_overall=7.5
    )
    user = service.create_user(payload)

    assert user.id is not None
    assert user.email == "service_test@example.com"
    assert user.password != "securepassword123"


def test_create_user_conflict_email(db_session: Session, mock_user: User) -> None:
    """Tests that registering with an existing email raises ConflictError."""
    service = UserService(db_session)
    payload = UserRegister(email=mock_user.email, password="password123")

    with pytest.raises(ConflictError):
        service.create_user(payload)


def test_authenticate_user_success_and_failures(db_session: Session, mock_user: User) -> None:
    """Tests authenticating email/password users and rejecting invalid/OAuth-only logins."""
    service = UserService(db_session)

    authenticated = service.authenticate_user(mock_user.email, "password123")
    assert authenticated is not None
    assert authenticated.id == mock_user.id

    assert service.authenticate_user(mock_user.email, "wrong_password") is None
    assert service.authenticate_user("missing@example.com", "password123") is None

    oauth_user = service.get_or_create_google_user("oauth_only@example.com", "OAuth", None)
    assert service.authenticate_user(oauth_user.email, "password123") is None


def test_get_user_by_id_success(db_session: Session, mock_user: User) -> None:
    """Tests retrieving an existing user by ID."""
    service = UserService(db_session)
    user = service.get_user_by_id(mock_user.id)
    assert user.id == mock_user.id


def test_get_user_not_found(db_session: Session) -> None:
    """Tests that getting a non-existent user raises ResourceNotFoundError."""
    service = UserService(db_session)
    with pytest.raises(ResourceNotFoundError):
        service.get_user_by_id(uuid.uuid4())


def test_get_or_create_google_user_new(db_session: Session) -> None:
    """Tests creating a new user profile when signing in with Google for the first time."""
    service = UserService(db_session)
    user = service.get_or_create_google_user(
        email="new_google_student@example.com",
        full_name="Google Student",
        avatar_url="https://example.com/avatar.png",
    )

    assert user.id is not None
    assert user.email == "new_google_student@example.com"
    assert user.full_name == "Google Student"
    assert user.avatar_url == "https://example.com/avatar.png"
    assert user.password is None


def test_get_or_create_google_user_existing(db_session: Session, mock_user: User) -> None:
    """Tests retrieving an existing user profile when logging in with Google again."""
    service = UserService(db_session)
    user = service.get_or_create_google_user(
        email=mock_user.email,
        full_name="Existing User",
        avatar_url="https://example.com/avatar.png",
    )

    assert user.id == mock_user.id
    assert user.email == mock_user.email


def test_update_user_clears_nullable_exam_date(db_session: Session, mock_user: User) -> None:
    """Tests setting and subsequently clearing exam_date to None."""
    service = UserService(db_session)
    scheduled = service.update_user(mock_user.id, UserUpdate(exam_date=date(2027, 5, 1)))
    assert scheduled.exam_date == date(2027, 5, 1)

    cleared = service.update_user(mock_user.id, UserUpdate(exam_date=None))
    assert cleared.exam_date is None
