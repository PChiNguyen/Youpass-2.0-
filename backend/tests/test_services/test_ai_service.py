import io
from unittest.mock import MagicMock, patch

import pytest
from PIL import Image

from core.exceptions import AppException, ThirdPartyServiceError
from schemas.ai_schemas import (
    AIExplanationSchema,
    WritingCorrectionItem,
    WritingCriterionScore,
    WritingFeedbackSchema,
)
from services.ai_service import AIService, normalize_writing_image, round_ielts_band


def _make_sample_png_bytes(width: int = 1200, height: int = 800) -> bytes:
    img = Image.new("RGB", (width, height), color=(240, 240, 240))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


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


def test_round_ielts_band_official_cutoffs() -> None:
    """Rounds IELTS Writing criteria averages using half-up 0.5 rules."""
    assert round_ielts_band(6.25) == 6.5
    assert round_ielts_band(6.75) == 7.0
    assert round_ielts_band(6.125) == 6.0
    assert round_ielts_band(10.5) == 9.0
    assert round_ielts_band(-1.0) == 0.0


def test_normalize_writing_image_converts_and_rejects_invalid() -> None:
    """Converts valid PNG/JPG/WEBP images to <= 1024px WebP and rejects invalid payloads."""
    raw_png = _make_sample_png_bytes(width=1600, height=1000)
    webp_bytes, mime_type = normalize_writing_image(raw_png)

    assert mime_type == "image/webp"
    with Image.open(io.BytesIO(webp_bytes)) as normalized:
        assert normalized.format == "WEBP"
        assert max(normalized.size) <= 1024

    with pytest.raises(AppException, match="Invalid or corrupted"):
        normalize_writing_image(b"not-an-image")

    with pytest.raises(AppException, match="4 MB"):
        normalize_writing_image(raw_png, max_bytes=100)


def test_grade_writing_multimodal_recomputes_band() -> None:
    """Sends Task 1 image bytes + rubric context and recomputes 0.5-rounded overall band."""
    ai_raw = WritingFeedbackSchema(
        overall_band=5.0,
        task_type="task1",
        summary="Clear overview with minor lexical repetition.",
        criteria=[
            WritingCriterionScore(
                criterion="task_response",
                label="Task Achievement",
                band=6.0,
                feedback="Covers main trends.",
            ),
            WritingCriterionScore(
                criterion="coherence_cohesion",
                label="Coherence and Cohesion",
                band=6.0,
                feedback="Logical sequencing.",
            ),
            WritingCriterionScore(
                criterion="lexical_resource",
                label="Lexical Resource",
                band=6.0,
                feedback="Adequate vocabulary.",
            ),
            WritingCriterionScore(
                criterion="grammatical_range_accuracy",
                label="Grammatical Range and Accuracy",
                band=7.0,
                feedback="Good complex clauses.",
            ),
        ],
        strengths=["Clear trend overview"],
        improvements=["Vary comparison adverbs"],
        corrections=[
            WritingCorrectionItem(
                original="increased fastly",
                suggestion="rose sharply",
                reason="Natural academic collocation",
            )
        ],
        chart_overview="Line graph comparing renewable share from 2010 to 2020.",
    )
    mock_client = MagicMock()
    mock_response = MagicMock()
    mock_response.text = ai_raw.model_dump_json()
    mock_client.models.generate_content.return_value = mock_response

    webp_bytes, mime_type = normalize_writing_image(_make_sample_png_bytes(400, 300))
    with patch("services.ai_service.genai.Client", return_value=mock_client):
        service = AIService(api_key="dummy-key", timeout_ms=45_000)
        result = service.grade_writing(
            task_type="task1",
            prompt="Summarize the chart.",
            essay="The chart shows renewable energy growth over ten years.",
            target_band=7.0,
            rubric_context="CUSTOM RUBRIC: Penalize missing overview.",
            image_bytes=webp_bytes,
            image_mime_type=mime_type,
        )

    assert result.overall_band == 6.5
    assert result.chart_overview is not None
    call_kwargs = mock_client.models.generate_content.call_args.kwargs
    assert len(call_kwargs["contents"]) == 2
    assert "CUSTOM RUBRIC: Penalize missing overview." in call_kwargs["config"].system_instruction
    assert "target band is 7.0" in call_kwargs["config"].system_instruction
