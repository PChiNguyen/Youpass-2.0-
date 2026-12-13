import functools
import hashlib
import json
import logging
import os
from collections.abc import Callable
from dataclasses import asdict, is_dataclass
from typing import Any

from core.redis import get_redis_client

logger = logging.getLogger("uvicorn.error")


def _is_testing_env() -> bool:
    return os.getenv("TESTING", "False").lower() in ("true", "1")


def _build_cache_key(
    prefix: str,
    use_hash: bool,
    args: tuple[Any, ...],
    kwargs: dict[str, Any],
) -> str:
    has_instance_self = (
        bool(args)
        and hasattr(args[0], "__class__")
        and not isinstance(args[0], str | int | float | dict | list)
    )
    start_idx = 1 if has_instance_self else 0
    clean_args = [str(arg) for arg in args[start_idx:]]
    clean_kwargs = [f"{k}={v}" for k, v in sorted(kwargs.items())]
    param_string = ":".join(clean_args + clean_kwargs)

    if use_hash:
        hashed_params = hashlib.sha256(param_string.encode("utf-8")).hexdigest()
        return f"{prefix}:{hashed_params}"
    return f"{prefix}:{param_string}".strip(":")


def _serialize_item(item: Any) -> Any:
    if is_dataclass(item) and not isinstance(item, type):
        return asdict(item)
    if hasattr(item, "__table__"):
        return {str(c.name): getattr(item, c.name) for c in item.__table__.columns}
    return item


def _serialize_result(result: Any) -> Any:
    if isinstance(result, list):
        return [_serialize_item(item) for item in result]
    return _serialize_item(result)


def cache_response(prefix: str, ttl: int = 3600, use_hash: bool = False) -> Callable:
    """Unified reusable decorator to cache any function output in Redis."""

    def decorator(func: Callable) -> Callable:
        @functools.wraps(func)
        def wrapper(*args: Any, **kwargs: Any) -> Any:
            if _is_testing_env():
                return func(*args, **kwargs)

            redis_db = get_redis_client()
            cache_key = _build_cache_key(prefix, use_hash, args, kwargs)

            try:
                cached_data = redis_db.get(cache_key)
                if isinstance(cached_data, str | bytes) and cached_data:
                    logger.info(f"⚡ [REDIS HIT]: Serving from cache -> {cache_key}")
                    return json.loads(cached_data)
            except Exception as e:
                logger.warning(f"⚠️ [REDIS WARNING]: Failed to read cache: {e}")

            logger.info(f"🐢 [REDIS MISS]: Fetching from DB -> {cache_key}")
            result = func(*args, **kwargs)
            if result is None:
                return None

            serialized = _serialize_result(result)
            try:
                redis_db.setex(name=cache_key, time=ttl, value=json.dumps(serialized, default=str))
            except Exception as e:
                logger.warning(f"⚠️ [REDIS WARNING]: Failed to write cache: {e}")

            return serialized

        return wrapper

    return decorator


def invalidate_cache(prefixes: list[str]) -> Callable:
    """Decorator to automatically clear Redis cache keys matching given prefixes."""

    def decorator(func: Callable) -> Callable:
        @functools.wraps(func)
        def wrapper(*args: Any, **kwargs: Any) -> Any:
            result = func(*args, **kwargs)
            if _is_testing_env():
                return result

            try:
                redis_db = get_redis_client()
                for prefix in prefixes:
                    keys_to_delete = list(redis_db.scan_iter(match=f"{prefix}*"))
                    if keys_to_delete:
                        redis_db.delete(*keys_to_delete)
                        logger.info(
                            f"🧹 [REDIS INVALIDATE]: Deleted {len(keys_to_delete)} keys matching prefix '{prefix}*'"
                        )
            except Exception as e:
                logger.warning(f"⚠️ [REDIS WARNING]: Failed to invalidate cache: {e}")

            return result

        return wrapper

    return decorator
