# tests/test_api_submission.py
import uuid
from datetime import timedelta

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from db.models.submission import Submission
from db.models.test import SkillType, Test
from repo.test_repo import TestRepo


def test_create_submission_success(client: TestClient, user_token: str, mock_test: Test):
    """Tests creating a submission successfully with Bearer token authentication."""
    headers = {"Authorization": f"Bearer {user_token}"}
    response = client.post(
        "/api/submissions/",
        json={"test_id": str(mock_test.id), "user_answers": {"q1": "Climate change"}},
        headers=headers,
    )
    assert response.status_code == 201, f"Raw Error Response: {response.text}"
    data = response.json()
    assert data["test_id"] == str(mock_test.id)
    assert "raw_score" in data
    assert "achieved_band" in data
    assert "id" in data


def test_get_my_submissions(client: TestClient, user_token: str, mock_submission: Submission):
    """Tests fetching user submission history with Bearer token authentication."""
    headers = {"Authorization": f"Bearer {user_token}"}
    response = client.get("/api/submissions/me", headers=headers)
    assert response.status_code == 200, f"Raw Error Response: {response.text}"
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 1
    assert data[0]["id"] == str(mock_submission.id)


def test_get_submission_by_id(client: TestClient, user_token: str, mock_submission: Submission):
    """Tests fetching a specific submission by ID with Bearer token authentication."""
    headers = {"Authorization": f"Bearer {user_token}"}
    response = client.get(f"/api/submissions/{mock_submission.id}", headers=headers)
    assert response.status_code == 200, f"Raw Error Response: {response.text}"
    data = response.json()
    assert data["id"] == str(mock_submission.id)
    assert data["raw_score"] == mock_submission.raw_score


def test_delete_submission_success(
    client: TestClient, user_token: str, mock_submission: Submission
):
    """Tests deleting a submission record with Bearer token authentication."""
    headers = {"Authorization": f"Bearer {user_token}"}
    response = client.delete(f"/api/submissions/{mock_submission.id}", headers=headers)
    assert response.status_code == 204, f"Raw Error Response: {response.text}"


def test_get_my_dashboard_submissions_and_errors(
    client: TestClient, db_session: Session, user_token: str
):
    """Tests dashboard history and latest-attempt Reading/Listening error aggregation."""
    repo = TestRepo(db_session)
    reading_test = repo.create(
        slug="dash-reading-drill",
        title="Dashboard Reading Drill",
        skill_type=SkillType.READING,
        category="Passage 1",
        content={
            "questions": [
                {
                    "id": "1",
                    "number": 1,
                    "type": "true_false_not_given",
                    "prompt": "Elephants fear bees.",
                    "correct_answer": "TRUE",
                },
                {
                    "id": "2",
                    "number": 2,
                    "type": "gap_filling",
                    "prompt": "Farmers sell _____.",
                    "correct_answer": "honey",
                },
            ]
        },
    )
    listening_test = repo.create(
        slug="dash-listening-drill",
        title="Dashboard Listening Drill",
        skill_type=SkillType.LISTENING,
        category="Section 1",
        content={
            "questions": [
                {
                    "id": "1",
                    "number": 1,
                    "type": "gap_filling",
                    "prompt": "Room type: _____",
                    "correct_answer": "double",
                }
            ]
        },
    )
    headers = {"Authorization": f"Bearer {user_token}"}

    # Attempt 1 on reading_test: Q1 wrong, Q2 blank
    res1 = client.post(
        "/api/submissions/",
        json={"test_id": str(reading_test.id), "user_answers": {"1": "FALSE"}},
        headers=headers,
    )
    assert res1.status_code == 201
    sub1 = db_session.get(Submission, uuid.UUID(res1.json()["id"]))
    assert sub1 is not None
    sub1.submitted_at = sub1.submitted_at - timedelta(minutes=5)
    db_session.commit()

    # Attempt 2 on reading_test: Q1 fixed, Q2 still wrong
    res2 = client.post(
        "/api/submissions/",
        json={"test_id": str(reading_test.id), "user_answers": {"1": "TRUE", "2": "sugar"}},
        headers=headers,
    )
    assert res2.status_code == 201

    # Attempt 1 on listening_test: Q1 wrong
    res3 = client.post(
        "/api/submissions/",
        json={"test_id": str(listening_test.id), "user_answers": {"1": "single"}},
        headers=headers,
    )
    assert res3.status_code == 201

    dash_res = client.get("/api/submissions/me/dashboard", headers=headers)
    assert dash_res.status_code == 200, dash_res.text
    payload = dash_res.json()

    assert len(payload["history"]) == 3
    assert payload["history"][0]["total_questions"] >= 1

    # Only latest attempt per test contributes to active errors
    assert len(payload["errors"]) == 2
    error_keys = {
        (item["skill_type"], item["question_id"], item["user_answer"]) for item in payload["errors"]
    }
    assert error_keys == {
        ("reading", "2", "sugar"),
        ("listening", "1", "single"),
    }
    assert len(payload["error_summary"]) == 2
