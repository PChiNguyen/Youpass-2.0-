#!/bin/bash

set -e

echo "Running Alembic database migrations..."
alembic upgrade head

if [ -n "${REDIS_URL:-}" ]; then
    echo "Starting Celery worker..."
    celery -A core.celery_app worker \
        --pool=threads \
        --concurrency=2 \
        --without-gossip \
        --without-mingle \
        --without-heartbeat \
        --loglevel=info &
else
    echo "REDIS_URL is not set; skipping Celery worker startup."
fi

echo "Starting FastAPI server..."
exec uvicorn main:app --host 0.0.0.0 --port "${PORT:-8000}"