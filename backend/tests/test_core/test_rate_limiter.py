from unittest.mock import MagicMock

import pytest
import redis
from fastapi import HTTPException, Request

from core.rate_limiter import RateLimiter


def _build_request(
    path: str = "/api/auth/login",
    forwarded_for: str | None = None,
) -> Request:
    headers: list[tuple[bytes, bytes]] = []
    if forwarded_for is not None:
        headers.append((b"x-forwarded-for", forwarded_for.encode("utf-8")))

    scope = {
        "type": "http",
        "path": path,
        "headers": headers,
        "client": ("127.0.0.1", 5000),
    }
    return Request(scope)


def test_rate_limiter_allows_then_blocks_with_x_forwarded_for(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Allows requests up to limit and returns 429 using first X-Forwarded-For IP."""
    monkeypatch.delenv("TESTING", raising=False)

    fake_redis = MagicMock()
    fake_redis.incr.side_effect = [1, 2, 3]
    fake_redis.ttl.return_value = 42

    limiter = RateLimiter(requests_limit=2, window_seconds=60)
    req = _build_request(forwarded_for="203.0.113.5, 10.0.0.1")

    limiter(req, fake_redis)
    limiter(req, fake_redis)

    with pytest.raises(HTTPException) as exc_info:
        limiter(req, fake_redis)

    assert exc_info.value.status_code == 429
    assert exc_info.value.detail == "Too many requests. Please retry in 42 seconds."
    assert exc_info.value.headers == {"Retry-After": "42"}
    fake_redis.incr.assert_called_with("rate_limit:203.0.113.5:/api/auth/login")
    fake_redis.expire.assert_called_once_with("rate_limit:203.0.113.5:/api/auth/login", 60)


def test_rate_limiter_bypasses_when_testing_env_set(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Skips Redis calls cleanly when TESTING=1."""
    monkeypatch.setenv("TESTING", "1")
    fake_redis = MagicMock()
    limiter = RateLimiter(requests_limit=1, window_seconds=60)

    limiter(_build_request(), fake_redis)
    fake_redis.incr.assert_not_called()


def test_rate_limiter_fails_open_on_redis_error(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Fails open without crashing when Redis is unreachable."""
    monkeypatch.delenv("TESTING", raising=False)
    fake_redis = MagicMock()
    fake_redis.incr.side_effect = redis.ConnectionError("Redis offline")

    limiter = RateLimiter(requests_limit=1, window_seconds=60)
    limiter(_build_request(), fake_redis)


def test_rate_limiter_heals_missing_ttl(monkeypatch: pytest.MonkeyPatch) -> None:
    """Restores expiry if Redis key has ttl < 0 when blocking."""
    monkeypatch.delenv("TESTING", raising=False)
    fake_redis = MagicMock()
    fake_redis.incr.return_value = 5
    fake_redis.ttl.return_value = -1

    limiter = RateLimiter(requests_limit=2, window_seconds=30)

    with pytest.raises(HTTPException) as exc_info:
        limiter(_build_request(), fake_redis)

    assert exc_info.value.status_code == 429
    assert exc_info.value.detail == "Too many requests. Please retry in 30 seconds."
    fake_redis.expire.assert_called_with("rate_limit:127.0.0.1:/api/auth/login", 30)
