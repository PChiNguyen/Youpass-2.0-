# tests/test_api/test_auth.py
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from core.config import settings
from db.models.user import User


def test_register_success(client: TestClient) -> None:
    """Tests successful user registration using UserRegister with bounded password."""
    response = client.post(
        "/api/auth/register",
        json={
            "email": "newuser@example.com",
            "password": "securepassword123",
            "full_name": "New Student",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "newuser@example.com"
    assert data["full_name"] == "New Student"
    assert "id" in data


def test_register_short_password_returns_422(client: TestClient) -> None:
    """Rejects passwords shorter than 8 characters."""
    response = client.post(
        "/api/auth/register",
        json={
            "email": "weakpass@example.com",
            "password": "short",
            "full_name": "Weak Pass",
        },
    )
    assert response.status_code == 422


def test_login_success(client: TestClient, mock_user: User) -> None:
    """Tests successful login returning JSON access_token without insecure cookies."""
    response = client.post(
        "/api/auth/login",
        json={"email": "test_mvp@example.com", "password": "password123"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data.get("message") == "Login successful"
    assert "access_token" in data
    assert "access_token" not in response.cookies


def test_login_invalid_password(client: TestClient, mock_user: User) -> None:
    """Tests login failure when entering incorrect password."""
    response = client.post(
        "/api/auth/login",
        json={"email": "test_mvp@example.com", "password": "wrong_password"},
    )
    assert response.status_code == 401
    assert response.json()["detail"] == "Incorrect email or password"


def test_login_nonexistent_user(client: TestClient) -> None:
    """Tests login failure for email not registered in database."""
    response = client.post(
        "/api/auth/login",
        json={"email": "notfound@example.com", "password": "password123"},
    )
    assert response.status_code == 401
    assert response.json()["detail"] == "Incorrect email or password"


def test_get_current_user_success(client: TestClient, mock_user: User, user_token: str) -> None:
    """Tests get_current_user dependency with a valid JWT Bearer token."""
    headers = {"Authorization": f"Bearer {user_token}"}
    response = client.get("/api/auth/me", headers=headers)

    assert response.status_code == 200
    assert response.json()["email"] == mock_user.email
    assert response.json()["target_overall"] == 7.0


def test_patch_me_ignores_email_and_clears_exam_date(
    client: TestClient, mock_user: User, user_token: str
) -> None:
    """Ensures PATCH /me cannot overwrite email and supports clearing exam_date."""
    headers = {"Authorization": f"Bearer {user_token}"}

    set_res = client.patch(
        "/api/auth/me",
        json={"email": "hijack@example.com", "exam_date": "2027-06-15"},
        headers=headers,
    )
    assert set_res.status_code == 200
    assert set_res.json()["email"] == mock_user.email
    assert set_res.json()["exam_date"] == "2027-06-15"

    clear_res = client.patch(
        "/api/auth/me",
        json={"exam_date": None},
        headers=headers,
    )
    assert clear_res.status_code == 200
    assert clear_res.json()["exam_date"] is None


def test_get_current_user_unauthorized(client: TestClient) -> None:
    """Tests get_current_user dependency when missing authentication token."""
    response = client.get("/api/auth/me")
    assert response.status_code == 401


@patch("api.auth.id_token.verify_oauth2_token")
def test_google_login_success(mock_verify, client: TestClient) -> None:
    """Tests Google login with verified audience and email_verified=True."""
    mock_verify.return_value = {
        "aud": settings.GOOGLE_CLIENT_ID,
        "email": "googleuser@example.com",
        "email_verified": True,
        "name": "Google User",
        "picture": "https://accounts.google.com/avatar.png",
    }

    response = client.post(
        "/api/auth/google-login",
        json={"token": "mock_google_id_token"},
    )

    assert response.status_code == 200
    data = response.json()
    assert data.get("message") == "Google login successful"
    assert "access_token" in data
    assert "access_token" not in response.cookies
    assert mock_verify.call_args.args[2] == settings.GOOGLE_CLIENT_ID


@patch("api.auth.id_token.verify_oauth2_token")
def test_google_login_wrong_audience_returns_401(mock_verify, client: TestClient) -> None:
    """Rejects tokens failing Google audience/signature verification without leaking details."""
    mock_verify.side_effect = ValueError("Token has wrong audience: evil-app")

    response = client.post(
        "/api/auth/google-login",
        json={"token": "forged_or_other_app_token"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid Google token."
    assert "evil-app" not in response.text


@patch("api.auth.id_token.verify_oauth2_token")
def test_google_login_unverified_email_returns_401(mock_verify, client: TestClient) -> None:
    """Rejects Google accounts whose email_verified claim is false."""
    mock_verify.return_value = {
        "aud": settings.GOOGLE_CLIENT_ID,
        "email": "unverified@example.com",
        "email_verified": False,
    }

    response = client.post(
        "/api/auth/google-login",
        json={"token": "unverified_email_token"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Google account email is not verified."


def test_google_login_unconfigured_client_id_returns_503(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Returns 503 cleanly when GOOGLE_CLIENT_ID is not configured."""
    monkeypatch.setattr(settings, "GOOGLE_CLIENT_ID", "")

    response = client.post(
        "/api/auth/google-login",
        json={"token": "any_token"},
    )

    assert response.status_code == 503
