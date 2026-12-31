from uuid import uuid4

import pytest
from pydantic import ValidationError

from schemas.user_schemas import UserCreate, UserRegister, UserResponse, UserUpdate


def test_user_create_valid() -> None:
    user = UserCreate(email="test@example.com", password="securepassword123", target_overall=7.5)
    assert user.email == "test@example.com"
    assert user.target_overall == 7.5


def test_user_create_invalid_email() -> None:
    with pytest.raises(ValidationError):
        UserCreate(email="not-an-email", password="securepassword123")


def test_user_register_rejects_short_password_and_invalid_band() -> None:
    with pytest.raises(ValidationError):
        UserRegister(email="short@example.com", password="123")

    with pytest.raises(ValidationError):
        UserRegister(
            email="band@example.com",
            password="securepassword123",
            target_overall=9.5,
        )


def test_user_update_partial_excludes_email_and_role() -> None:
    update_data = UserUpdate(target_overall=8.0)
    assert update_data.target_overall == 8.0
    assert update_data.password is None
    assert "email" not in UserUpdate.model_fields
    assert "role" not in UserUpdate.model_fields


def test_user_update_validates_password_band_and_nullable_exam_date() -> None:
    with pytest.raises(ValidationError):
        UserUpdate(password="short")

    with pytest.raises(ValidationError):
        UserUpdate(target_reading=-0.5)

    clear_date = UserUpdate(exam_date=None)
    assert clear_date.model_dump(exclude_unset=True) == {"exam_date": None}


def test_user_response_exposes_role_default() -> None:
    user = UserResponse(id=uuid4(), email="student@example.com")
    assert user.role == "student"
