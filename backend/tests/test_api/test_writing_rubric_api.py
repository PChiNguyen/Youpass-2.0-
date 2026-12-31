from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from services.rubric_service import RubricService


def test_student_forbidden_from_rubric_endpoints(client: TestClient, user_token: str) -> None:
    """Students cannot read or mutate admin AI rubric documents."""
    headers = {"Authorization": f"Bearer {user_token}"}
    assert client.get("/api/writing/rubrics/", headers=headers).status_code == 403
    assert (
        client.post(
            "/api/writing/rubrics/",
            json={"title": "Test", "content": "At least ten characters here."},
            headers=headers,
        ).status_code
        == 403
    )


def test_admin_upload_toggle_and_delete_rubric(client: TestClient, admin_token: str) -> None:
    """Admin can upload .md files, reject unsupported files, toggle active status, and delete."""
    headers = {"Authorization": f"Bearer {admin_token}"}

    bad_res = client.post(
        "/api/writing/rubrics/upload",
        headers=headers,
        files={"file": ("notes.pdf", b"%PDF-1.4 fake", "application/pdf")},
        data={"task_type": "task1", "doc_type": "guideline"},
    )
    assert bad_res.status_code == 400
    assert "Only .txt and .md" in bad_res.json()["detail"]

    upload_res = client.post(
        "/api/writing/rubrics/upload",
        headers=headers,
        files={
            "file": (
                "my_task1_rules.md",
                b"Always cap Task Achievement at 5.0 if the overview is missing.",
                "text/markdown",
            )
        },
        data={"task_type": "task1", "doc_type": "guideline", "title": "Overview Rule"},
    )
    assert upload_res.status_code == 201, upload_res.text
    doc = upload_res.json()
    assert doc["title"] == "Overview Rule"
    assert doc["is_active"] is True

    patch_res = client.patch(
        f"/api/writing/rubrics/{doc['id']}",
        headers=headers,
        json={"is_active": False},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["is_active"] is False

    list_res = client.get("/api/writing/rubrics/", headers=headers)
    assert list_res.status_code == 200
    assert any(item["id"] == doc["id"] for item in list_res.json())

    del_res = client.delete(f"/api/writing/rubrics/{doc['id']}", headers=headers)
    assert del_res.status_code == 204


def test_rubric_service_disk_fallback_and_seeding(db_session: Session) -> None:
    """Falls back to disk descriptors when DB is empty and seeds idempotently."""
    service = RubricService(db_session)

    fallback_ctx = service.build_rubric_context("task2")
    assert "Band 7.5 Anchor" in fallback_ctx

    seeded = service.seed_default_rubrics()
    assert len(seeded) == 2
    assert service.seed_default_rubrics() == []

    db_ctx = service.build_rubric_context("task1")
    assert "Official Task 1 Academic Band Descriptors" in db_ctx
