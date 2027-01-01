import os

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "YouPass 2.0"
    API_V1_STR: str = "/api/v1"

    SECRET_KEY: str = Field(
        default="dev-only-secret-key-change-in-production",
        min_length=16,
    )
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7

    SQLALCHEMY_DATABASE_URL: str = "sqlite:///./sql_app.db"
    REDIS_URL: str = ""
    USE_CELERY: bool = False
    GEMINI_API_KEY: str = ""
    GEMINI_MODELS: str = "gemini-3.5-flash-lite,gemini-3.8-flash,gemini-2.5-flash-lite"
    GEMINI_TIMEOUT_MS: int = 55_000
    GOOGLE_CLIENT_ID: str = ""

    BACKEND_CORS_ORIGINS: list[str] = ["http://localhost:3000"]

    model_config = SettingsConfigDict(
        env_file=".env" if not os.getenv("TESTING") else ".env.test",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="allow",
    )


settings = Settings()
