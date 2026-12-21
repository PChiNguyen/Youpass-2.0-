import logging
import os

from google import genai
from google.genai import types

from core.config import settings
from core.exceptions import ThirdPartyServiceError
from schemas.ai_schemas import AIExplanationSchema

logger = logging.getLogger(__name__)


class AIService:
    FALLBACK_MODELS = ("gemini-2.5-flash", "gemini-1.5-flash")
    DEFAULT_TIMEOUT_MS = 15_000

    def __init__(
        self,
        api_key: str | None = None,
        timeout_ms: int = DEFAULT_TIMEOUT_MS,
    ) -> None:
        resolved_key = (
            api_key
            if api_key is not None
            else (settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY", ""))
        )
        if not resolved_key:
            raise ThirdPartyServiceError(
                message="Gemini API key is missing from environment variables."
            )

        self.client = genai.Client(
            api_key=resolved_key,
            http_options=types.HttpOptions(timeout=timeout_ms),
        )

    def generate_smart_error_payload(self, error_context: str) -> AIExplanationSchema:
        system_instruction = (
            "You are a coding assistant mentor. Analyze error context "
            "and provide clear, simple, actionable feedback with code examples."
        )

        last_exception: Exception | None = None
        for model_name in self.FALLBACK_MODELS:
            try:
                response = self.client.models.generate_content(
                    model=model_name,
                    contents=f"Analyze error context and suggest fix: {error_context}",
                    config=types.GenerateContentConfig(
                        system_instruction=system_instruction,
                        response_mime_type="application/json",
                        response_schema=AIExplanationSchema,
                    ),
                )
                if not response.text:
                    raise ThirdPartyServiceError(
                        message=f"Model '{model_name}' returned an empty response."
                    )
                return AIExplanationSchema.model_validate_json(response.text)
            except Exception as exc:
                logger.warning("AI call failed for model '%s': %s", model_name, exc)
                last_exception = exc

        if last_exception is None:
            raise ThirdPartyServiceError(
                message=(
                    "Failed to reach AI service across fallback models: "
                    "no model response was produced."
                )
            )

        raise ThirdPartyServiceError(
            message=f"Failed to reach AI service across fallback models: {last_exception!s}"
        )
