# ==========================================
# STAGE 1: BUILDER (Installs dependencies)
# ==========================================
FROM python:3.12-slim AS builder

WORKDIR /app

# Copy requirements first to leverage Docker layer caching
COPY requirements.txt .

# Install dependencies into a temporary prefix directory to keep image clean
RUN pip install --no-cache-dir --prefix=/install -r requirements.txt

# ==========================================
# STAGE 2: FINAL RUNNER (Production image)
# ==========================================
FROM python:3.12-slim

WORKDIR /app

# Copy installed Python packages from the builder stage
COPY --from=builder /install /usr/local

# Copy the rest of your backend source code into the container
COPY . .

# Strip Windows CRLF line endings from start.sh and set non-root ownership
RUN sed -i 's/\r$//' /app/start.sh && chmod +x /app/start.sh \
    && useradd -m appuser && chown -R appuser:appuser /app
USER appuser

# Expose the port FastAPI runs on
EXPOSE 8000

# Run Alembic migrations, optional Celery worker, and Uvicorn
CMD ["bash", "/app/start.sh"]