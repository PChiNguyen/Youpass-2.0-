from unittest.mock import MagicMock, patch

import pytest

from core.exceptions import ThirdPartyServiceError
from schemas.ai_schemas import AIExplanationSchema
from services.ai_service import AIService


def test_ai_service_missing_key_raises() -> None:
    """Missing API key raises ThirdPartyServiceError immediately."""
    with pytest.raises(ThirdPartyServiceError, match="Gemini API key is missing"):
        AIService(api_key="")


def test_ai_service_configures_http_timeout() -> None:
    """Client is initialized with explicit millisecond HttpOptions timeout."""
    with patch("services.ai_service.genai.Client") as mock_client_cls:
        AIService(api_key="dummy-key", timeout_ms=12_000)

    mock_client_cls.assert_called_once()
    http_options = mock_client_cls.call_args.kwargs["http_options"]
    assert http_options.timeout == 12_000


def test_ai_service_fallback_model_succeeds() -> None:
    """Falls back to secondary model when primary model fails."""
    expected = AIExplanationSchema(
        summary="Test summary",
        suggested_fix="Test fix",
        payload_details=[],
    )
    mock_client = MagicMock()
    mock_response = MagicMock()
    mock_response.text = expected.model_dump_json()
    mock_client.models.generate_content.side_effect = [
        RuntimeError("Primary timed out"),
        mock_response,
    ]

    with patch("services.ai_service.genai.Client", return_value=mock_client):
        service = AIService(api_key="dummy-key")
        result = service.generate_smart_error_payload("sample context")

    assert result == expected
    assert mock_client.models.generate_content.call_count == 2
