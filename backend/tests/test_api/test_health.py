from collections.abc import Generator
from pathlib import Path

from alembic.config import Config
from alembic.script import ScriptDirectory
from fastapi.testclient import TestClient
from sqlalchemy.exc import SQLAlchemyError

from db.session import get_db
from main import app


class _FailingSession:
    def execute(self, *_args: object, **_kwargs: object) -> None:
        raise SQLAlchemyError("internal db secret host unreachable")


def test_health_check_connected(client: TestClient) -> None:
    """GET /health returns 200 with connected database status when DB is reachable."""
    response = client.get("/health")

    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "operational"
    assert data["database"] == "connected"
    assert data["version"] == "2.0.0"
    assert "timestamp" in data


def test_health_check_db_failure_returns_503(client: TestClient) -> None:
    """GET /health returns 503 without leaking internal DB errors when SELECT 1 fails."""
    previous_override = app.dependency_overrides.get(get_db)

    def _override_failing_db() -> Generator[_FailingSession, None, None]:
        yield _FailingSession()

    app.dependency_overrides[get_db] = _override_failing_db
    try:
        response = client.get("/health")
    finally:
        if previous_override is not None:
            app.dependency_overrides[get_db] = previous_override
        else:
            app.dependency_overrides.pop(get_db, None)

    assert response.status_code == 503
    data = response.json()
    assert data["status"] == "unhealthy"
    assert data["database"] == "disconnected"
    assert "secret host" not in response.text


def test_alembic_single_head_linear_history() -> None:
    """Ensures Alembic migrations form a single unbroken chain without forked heads."""
    backend_dir = Path(__file__).resolve().parents[2]
    alembic_cfg = Config(str(backend_dir / "alembic.ini"))
    alembic_cfg.set_main_option("script_location", str(backend_dir / "alembic"))

    script = ScriptDirectory.from_config(alembic_cfg)
    heads = script.get_heads()

    assert heads == ["c84f4b26664d"]
    revisions = list(script.walk_revisions())
    assert len(revisions) == 5
