import os

import redis

from core.config import settings


def get_redis_url() -> str:
    return settings.REDIS_URL.strip() or os.getenv("REDIS_URL", "").strip()


def is_redis_configured() -> bool:
    return bool(get_redis_url())


# Lazy client; falls back to localhost URL when unused so imports never crash.
redis_client = redis.from_url(get_redis_url() or "redis://localhost:6379/0", decode_responses=True)


def get_redis_client() -> redis.Redis:
    """FastAPI dependency returning a Redis client."""
    configured_url = get_redis_url()
    if configured_url:
        return redis.from_url(configured_url, decode_responses=True)
    return redis_client
