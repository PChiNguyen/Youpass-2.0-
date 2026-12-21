# tests/test_api/test_submission_api.py
import uuid
from datetime import timedelta

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from core.security import create_access_token
from db.models.submission import Submission
from db.models.test import SkillType, Test
from db.models.user import User
from repo.test_repo import TestRepo


def test_create_submission_success(client: TestClient, user_token: str, mock_test: Test) -> None:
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
    assert isinstance(data["review_items"], list)
    assert "id" in data


def test_create_submission_returns_review_items_for_list_answers(
    client: TestClient, db_session: Session, user_token: str
) -> None:
    """Tests review_items generation and list[str] answer flattening."""
    test_obj = TestRepo(db_session).create(
        slug="review-list-answer-test",
        title="Multi Answer Review Test",
        skill_type=SkillType.READING,
        content={
            "questions": [
                {
                    "id": "1",
                    "number": 1,
                    "type": "multiple_choice_many",
                    "prompt": "Pick two letters.",
                    "correct_answer": ["A", "C"],
                },
                {
                    "id": "2",
                    "number": 2,
                    "type": "gap_filling",
                    "prompt": "Bees make _____.",
                    "correct_answer": "honey",
                },
            ]
        },
    )

    headers = {"Authorization": f"Bearer {user_token}"}
    res = client.post(
        "/api/submissions/",
        json={"test_id": str(test_obj.id), "user_answers": {"1": "C,A", "2": "sugar"}},
        headers=headers,
    )
    assert res.status_code == 201
    data = res.json()
    assert data["raw_score"] == 1.0
    assert data["review_items"] == [
        {
            "question_id": "1",
            "question_number": 1,
            "question_type": "multiple_choice_many",
            "prompt": "Pick two letters.",
            "user_answer": "C,A",
            "correct_answer": "A, C",
            "is_correct": True,
        },
        {
            "question_id": "2",
            "question_number": 2,
            "question_type": "gap_filling",
            "prompt": "Bees make _____.",
            "user_answer": "sugar",
            "correct_answer": "honey",
            "is_correct": False,
        },
    ]


def test_create_submission_rejects_oversized_user_answers(
    client: TestClient, user_token: str, mock_test: Test
) -> None:
    """Rejects payloads exceeding MAX_SUBMISSION_ANSWERS (200 entries) with 422."""
    headers = {"Authorization": f"Bearer {user_token}"}
    oversized = {f"q{i}": "A" for i in range(201)}
    res = client.post(
        "/api/submissions/",
        json={"test_id": str(mock_test.id), "user_answers": oversized},
        headers=headers,
    )
    assert res.status_code == 422


def test_create_submission_unpublished_test_returns_404(
    client: TestClient, db_session: Session, user_token: str
) -> None:
    """Tests that submitting to an unpublished test returns 404."""
    draft_test = TestRepo(db_session).create(
        slug="unpublished-submission-target",
        title="Hidden Draft Test",
        skill_type=SkillType.READING,
        is_published=False,
        content={"questions": [{"id": "q1", "correct_answer": "A"}]},
    )

    headers = {"Authorization": f"Bearer {user_token}"}
    response = client.post(
        "/api/submissions/",
        json={"test_id": str(draft_test.id), "user_answers": {"q1": "A"}},
        headers=headers,
    )
    assert response.status_code == 404


def test_get_my_submissions(
    client: TestClient, user_token: str, mock_submission: Submission
) -> None:
    """Tests fetching lean user submission history without review_items."""
    headers = {"Authorization": f"Bearer {user_token}"}
    response = client.get("/api/submissions/me", headers=headers)
    assert response.status_code == 200, f"Raw Error Response: {response.text}"
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 1
    assert data[0]["id"] == str(mock_submission.id)
    assert "review_items" not in data[0]


def test_get_my_submissions_rejects_oversized_limit(client: TestClient, user_token: str) -> None:
    """Tests that pagination limit > 100 is rejected with 422."""
    headers = {"Authorization": f"Bearer {user_token}"}
    response = client.get("/api/submissions/me?limit=500", headers=headers)
    assert response.status_code == 422


def test_get_submission_by_id(
    client: TestClient, user_token: str, mock_submission: Submission
) -> None:
    """Tests fetching a specific submission by ID including review_items."""
    headers = {"Authorization": f"Bearer {user_token}"}
    response = client.get(f"/api/submissions/{mock_submission.id}", headers=headers)
    assert response.status_code == 200, f"Raw Error Response: {response.text}"
    data = response.json()
    assert data["id"] == str(mock_submission.id)
    assert data["raw_score"] == mock_submission.raw_score
    assert isinstance(data["review_items"], list)


def test_submission_idor_get_and_delete_return_404(
    client: TestClient, db_session: Session, user_token: str, mock_submission: Submission
) -> None:
    """Ensures another student cannot read or delete someone else's submission."""
    other_user = User(email="idor_attacker@example.com")
    db_session.add(other_user)
    db_session.commit()
    db_session.refresh(other_user)

    attacker_headers = {
        "Authorization": f"Bearer {create_access_token(subject=str(other_user.id))}"
    }

    get_res = client.get(f"/api/submissions/{mock_submission.id}", headers=attacker_headers)
    assert get_res.status_code == 404

    del_res = client.delete(f"/api/submissions/{mock_submission.id}", headers=attacker_headers)
    assert del_res.status_code == 404

    owner_headers = {"Authorization": f"Bearer {user_token}"}
    owner_res = client.get(f"/api/submissions/{mock_submission.id}", headers=owner_headers)
    assert owner_res.status_code == 200


def test_delete_submission_success(
    client: TestClient, user_token: str, mock_submission: Submission
) -> None:
    """Tests deleting a submission record with Bearer token authentication."""
    headers = {"Authorization": f"Bearer {user_token}"}
    response = client.delete(f"/api/submissions/{mock_submission.id}", headers=headers)
    assert response.status_code == 204, f"Raw Error Response: {response.text}"


def test_get_my_dashboard_submissions_and_errors(
    client: TestClient, db_session: Session, user_token: str
) -> None:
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

    res2 = client.post(
        "/api/submissions/",
        json={"test_id": str(reading_test.id), "user_answers": {"1": "TRUE", "2": "sugar"}},
        headers=headers,
    )
    assert res2.status_code == 201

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

    assert len(payload["errors"]) == 2
    error_keys = {
        (item["skill_type"], item["question_id"], item["user_answer"]) for item in payload["errors"]
    }
    assert error_keys == {
        ("reading", "2", "sugar"),
        ("listening", "1", "single"),
    }
    assert len(payload["error_summary"]) == 2


def test_get_my_best_scores_aggregates_max_per_test(
    client: TestClient, db_session: Session, user_token: str
) -> None:
    """Aggregates max band and raw score per test_id and requires authentication."""
    assert client.get("/api/submissions/me/best-scores").status_code == 401

    repo = TestRepo(db_session)
    full_test = repo.create(
        slug="best-scores-full-test",
        title="Best Scores Full Test",
        skill_type=SkillType.READING,
        content={
            "questions": [{"id": str(i), "number": i, "correct_answer": "A"} for i in range(1, 41)]
        },
    )
    drill_test = repo.create(
        slug="best-scores-drill-test",
        title="Best Scores Drill",
        skill_type=SkillType.READING,
        content={"questions": [{"id": "1", "number": 1, "correct_answer": "TRUE"}]},
    )

    headers = {"Authorization": f"Bearer {user_token}"}
    assert (
        client.post(
            "/api/submissions/",
            json={
                "test_id": str(full_test.id),
                "user_answers": {str(i): "A" for i in range(1, 26)},
            },
            headers=headers,
        ).status_code
        == 201
    )
    assert (
        client.post(
            "/api/submissions/",
            json={
                "test_id": str(full_test.id),
                "user_answers": {str(i): "A" for i in range(1, 36)},
            },
            headers=headers,
        ).status_code
        == 201
    )
    assert (
        client.post(
            "/api/submissions/",
            json={"test_id": str(drill_test.id), "user_answers": {"1": "TRUE"}},
            headers=headers,
        ).status_code
        == 201
    )

    res = client.get("/api/submissions/me/best-scores", headers=headers)
    assert res.status_code == 200
    payload = res.json()
    assert payload[str(full_test.id)] == {"best_band": 8.0, "best_raw_score": 35.0}
    assert payload[str(drill_test.id)] == {"best_band": None, "best_raw_score": 1.0}
