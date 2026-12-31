import os
import ssl
from typing import Any

from celery import Celery

from core.config import settings

REDIS_URL = (
    settings.REDIS_URL.strip() or os.getenv("REDIS_URL", "").strip() or "redis://localhost:6379/0"
)

celery_app = Celery(
    "_backend_worker",
    broker=REDIS_URL,
    include=["workers.tasks"],
)

celery_config: dict[str, Any] = {
    "task_serializer": "json",
    "accept_content": ["json"],
    "result_serializer": "json",
    "timezone": "UTC",
    "enable_utc": True,
    "task_track_started": False,
    "task_ignore_result": True,
    "worker_prefetch_multiplier": 1,
    "broker_connection_retry_on_startup": True,
    "broker_transport_options": {"visibility_timeout": 3600},
}

if REDIS_URL.startswith("rediss://"):
    celery_config["broker_use_ssl"] = {"ssl_cert_reqs": ssl.CERT_REQUIRED}

celery_app.conf.update(**celery_config)
