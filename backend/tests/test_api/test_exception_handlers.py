import uuid
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient

from core import exception_handlers
from core.exceptions import AppException, DatabaseValidationError
from db.models.user import User


def test_exception_handlers_decoupled_from_ai_service() -> None:
    """Ensures exception handlers do not import or invoke AIService."""
    assert not hasattr(exception_handlers, "AIService")


def test_not_found_returns_detail_without_ai_call(client: TestClient) -> None:
    """ResourceNotFoundError returns 404 JSON with 'detail' and never touches Gemini."""
    missing_id = uuid.uuid4()
    with patch("services.ai_service.genai.Client") as mock_genai_client:
        response = client.get(f"/api/tests/{missing_id}")

    mock_genai_client.assert_not_called()
    assert response.status_code == 404
    body = response.json()
    assert "detail" in body
    assert str(missing_id) in body["detail"]
    assert "ai_suggestion" not in body
    assert "message" not in body


def test_conflict_returns_detail_without_ai_call(client: TestClient, mock_user: User) -> None:
    """ConflictError returns 409 JSON with 'detail' and never touches Gemini."""
    with patch("services.ai_service.genai.Client") as mock_genai_client:
        response = client.post(
            "/api/auth/register",
            json={
                "email": mock_user.email,
                "password": "securepassword123",
                "full_name": "Duplicate User",
            },
        )

    mock_genai_client.assert_not_called()
    assert response.status_code == 409
    body = response.json()
    assert body == {"detail": "Email address is already in use."}


def test_validation_and_app_exception_handlers_return_400_detail() -> None:
    """DatabaseValidationError and AppException both map cleanly to 400 {'detail': ...}."""
    temp_app = FastAPI()
    exception_handlers.register_exception_handlers(temp_app)

    @temp_app.get("/db-error")
    def trigger_db_error() -> None:
        raise DatabaseValidationError(message="Invalid foreign key")

    @temp_app.get("/app-error")
    def trigger_app_error() -> None:
        raise AppException(message="Domain error occurred")

    temp_client = TestClient(temp_app)

    db_res = temp_client.get("/db-error")
    assert db_res.status_code == 400
    assert db_res.json() == {"detail": "Invalid foreign key"}

    app_res = temp_client.get("/app-error")
    assert app_res.status_code == 400
    assert app_res.json() == {"detail": "Domain error occurred"}
