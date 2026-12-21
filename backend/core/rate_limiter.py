# core/rate_limiter.py
import logging
import os

import redis
from fastapi import Depends, HTTPException, Request, status

from core.redis import get_redis_client

logger = logging.getLogger(__name__)


def _extract_client_ip(request: Request) -> str:
    forwarded_for = request.headers.get("x-forwarded-for")
    if forwarded_for:
        first_ip = forwarded_for.split(",")[0].strip()
        if first_ip:
            return first_ip
    return request.client.host if request.client else "unknown"


class RateLimiter:
    def __init__(self, requests_limit: int = 10, window_seconds: int = 60):
        self.requests_limit = requests_limit
        self.window_seconds = window_seconds

    def __call__(
        self,
        request: Request,
        redis_db: redis.Redis = Depends(get_redis_client),
    ) -> None:
        if os.getenv("TESTING") == "1":
            return

        client_ip = _extract_client_ip(request)
        rate_key = f"rate_limit:{client_ip}:{request.url.path}"

        try:
            request_count = redis_db.incr(rate_key)
            if request_count == 1:
                redis_db.expire(rate_key, self.window_seconds)

            if request_count > self.requests_limit:
                ttl = redis_db.ttl(rate_key)
                if ttl < 0:
                    redis_db.expire(rate_key, self.window_seconds)
                    retry_after = self.window_seconds
                else:
                    retry_after = max(1, ttl)

                detail = f"Too many requests. Please retry in {retry_after} seconds."
                logger.warning(
                    "Rate limit exceeded for IP %s on %s",
                    client_ip,
                    request.url.path,
                )
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=detail,
                    headers={"Retry-After": str(retry_after)},
                )
        except redis.RedisError as exc:
            logger.warning("Rate limiter skipped (Redis unavailable): %s", exc)
