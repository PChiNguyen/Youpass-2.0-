# tests/test_api/test_test_api.py
from fastapi.testclient import TestClient

from db.models.test import Test


def test_create_test_success(client: TestClient, admin_token: str) -> None:
    """Tests creating a new IELTS test successfully with admin Bearer token."""
    headers = {"Authorization": f"Bearer {admin_token}"}
    response = client.post(
        "/api/tests/",
        json={
            "title": "Cambridge 19 - Reading Test 1",
            "skill_type": "reading",
            "category": "Passage 1",
            "content": {"questions": [{"id": "q1", "text": "Sample question text"}]},
        },
        headers=headers,
    )
    assert response.status_code == 201, f"Raw Error Response: {response.text}"
    data = response.json()
    assert data["title"] == "Cambridge 19 - Reading Test 1"
    assert data["skill_type"] == "reading"
    assert "id" in data


def test_student_cannot_create_update_or_delete_tests(
    client: TestClient, user_token: str, mock_test: Test
) -> None:
    """Tests that student accounts receive 403 Forbidden on test write operations."""
    student_headers = {"Authorization": f"Bearer {user_token}"}

    create_res = client.post(
        "/api/tests/",
        json={
            "title": "Unauthorized Student Test",
            "skill_type": "reading",
            "content": {"questions": []},
        },
        headers=student_headers,
    )
    assert create_res.status_code == 403

    patch_res = client.patch(
        f"/api/tests/{mock_test.id}",
        json={"title": "Hijacked Title"},
        headers=student_headers,
    )
    assert patch_res.status_code == 403

    del_res = client.delete(f"/api/tests/{mock_test.id}", headers=student_headers)
    assert del_res.status_code == 403


def test_unauthenticated_cannot_mutate_tests(client: TestClient, mock_test: Test) -> None:
    """Tests that unauthenticated requests receive 401 on test write routes."""
    assert (
        client.post(
            "/api/tests/",
            json={"title": "Anon", "skill_type": "reading", "content": {"questions": []}},
        ).status_code
        == 401
    )
    assert client.patch(f"/api/tests/{mock_test.id}", json={"title": "Anon"}).status_code == 401
    assert client.delete(f"/api/tests/{mock_test.id}").status_code == 401


def test_get_all_tests(client: TestClient, mock_test: Test) -> None:
    """Tests paginated summary response without leaking full test content."""
    response = client.get("/api/tests/")
    assert response.status_code == 200, f"Raw Error Response: {response.text}"
    data = response.json()
    assert data["total"] >= 1
    assert data["skip"] == 0
    assert data["limit"] == 20
    assert isinstance(data["items"], list)
    assert len(data["items"]) >= 1
    first_item = data["items"][0]
    assert "content" not in first_item
    assert "question_count" in first_item


def test_get_all_tests_filter_search_and_pagination(client: TestClient, admin_token: str) -> None:
    """Tests filtering by category, searching by title, and paginating with skip/limit."""
    headers = {"Authorization": f"Bearer {admin_token}"}
    for idx in range(3):
        res = client.post(
            "/api/tests/",
            json={
                "slug": f"paginated-bees-{idx}",
                "title": f"Bees Drill {idx}",
                "skill_type": "reading",
                "category": "Passage 2" if idx < 2 else "Passage 3",
                "content": {"questions": [{"id": "1"}]},
            },
            headers=headers,
        )
        assert res.status_code == 201

    filtered = client.get(
        "/api/tests/?skill_type=reading&category=Passage%202&q=bees&limit=1&skip=0"
    )
    assert filtered.status_code == 200
    payload = filtered.json()
    assert payload["total"] == 2
    assert len(payload["items"]) == 1
    assert payload["items"][0]["question_count"] == 1


def test_get_test_by_id_strips_correct_answer(client: TestClient, admin_token: str) -> None:
    """Tests public GET /api/tests/{id} preserves prompts/options while stripping correct_answer."""
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    create_res = client.post(
        "/api/tests/",
        json={
            "slug": "public-answer-strip-test",
            "title": "Public Answer Strip Test",
            "skill_type": "reading",
            "category": "Passage 1",
            "content": {
                "questions": [
                    {
                        "id": "1",
                        "number": 1,
                        "type": "true_false_not_given",
                        "prompt": "Secret answer should never appear publicly.",
                        "options": ["TRUE", "FALSE", "NOT GIVEN"],
                        "correct_answer": "FALSE",
                    }
                ]
            },
        },
        headers=admin_headers,
    )
    assert create_res.status_code == 201
    assert create_res.json()["content"]["questions"][0]["correct_answer"] == "FALSE"

    test_id = create_res.json()["id"]
    public_res = client.get(f"/api/tests/{test_id}")
    assert public_res.status_code == 200
    public_q = public_res.json()["content"]["questions"][0]
    assert public_q["prompt"] == "Secret answer should never appear publicly."
    assert public_q["options"] == ["TRUE", "FALSE", "NOT GIVEN"]
    assert "correct_answer" not in public_q


def test_unpublished_test_hidden_from_public_until_published_by_admin(
    client: TestClient, admin_token: str
) -> None:
    """Tests that unpublished tests return 404 publicly and appear once admin publishes."""
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    create_res = client.post(
        "/api/tests/",
        json={
            "slug": "hidden-draft-e2e",
            "title": "Hidden Draft Test",
            "skill_type": "reading",
            "is_published": False,
            "content": {"questions": [{"id": "1"}]},
        },
        headers=admin_headers,
    )
    assert create_res.status_code == 201
    draft_id = create_res.json()["id"]

    assert client.get(f"/api/tests/{draft_id}").status_code == 404
    catalog = client.get("/api/tests/?q=Hidden%20Draft").json()
    assert all(item["id"] != draft_id for item in catalog["items"])

    publish_res = client.patch(
        f"/api/tests/{draft_id}",
        json={"is_published": True},
        headers=admin_headers,
    )
    assert publish_res.status_code == 200
    assert client.get(f"/api/tests/{draft_id}").status_code == 200


def test_update_test_success(client: TestClient, admin_token: str, mock_test: Test) -> None:
    """Tests updating an existing test with admin Bearer token."""
    headers = {"Authorization": f"Bearer {admin_token}"}
    response = client.patch(
        f"/api/tests/{mock_test.id}", json={"title": "Updated Cambridge Title"}, headers=headers
    )
    assert response.status_code == 200, f"Raw Error Response: {response.text}"
    data = response.json()
    assert data["title"] == "Updated Cambridge Title"


def test_delete_test_success(client: TestClient, admin_token: str, mock_test: Test) -> None:
    """Tests deleting an IELTS test with admin Bearer token."""
    headers = {"Authorization": f"Bearer {admin_token}"}
    response = client.delete(f"/api/tests/{mock_test.id}", headers=headers)
    assert response.status_code == 204, f"Raw Error Response: {response.text}"


def test_get_all_tests_completion_status_filtering(
    client: TestClient, admin_token: str, user_token: str
) -> None:
    """Tests server-side completed/uncompleted catalog filtering and pagination."""
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    student_headers = {"Authorization": f"Bearer {user_token}"}

    created_ids: list[str] = []
    for idx in range(3):
        res = client.post(
            "/api/tests/",
            json={
                "slug": f"completion-filter-{idx}",
                "title": f"Completion Filter Test {idx}",
                "skill_type": "reading",
                "category": "Passage 1",
                "content": {"questions": [{"id": "1", "correct_answer": "TRUE"}]},
            },
            headers=admin_headers,
        )
        assert res.status_code == 201
        created_ids.append(res.json()["id"])

    assert (
        client.post(
            "/api/submissions/",
            json={"test_id": created_ids[0], "user_answers": {"1": "TRUE"}},
            headers=student_headers,
        ).status_code
        == 201
    )

    anon_completed = client.get("/api/tests/?completion_status=completed")
    assert anon_completed.status_code == 200
    assert anon_completed.json()["total"] == 0
    assert client.get("/api/tests/?completion_status=invalid").status_code == 422

    comp_res = client.get(
        "/api/tests/?skill_type=reading&q=Completion%20Filter&completion_status=completed",
        headers=student_headers,
    )
    assert comp_res.status_code == 200
    assert comp_res.json()["total"] == 1
    assert comp_res.json()["items"][0]["id"] == created_ids[0]

    uncomp_res = client.get(
        "/api/tests/?skill_type=reading&q=Completion%20Filter&completion_status=uncompleted&limit=1",
        headers=student_headers,
    )
    assert uncomp_res.status_code == 200
    assert uncomp_res.json()["total"] == 2
    assert len(uncomp_res.json()["items"]) == 1
    assert uncomp_res.json()["items"][0]["id"] != created_ids[0]


def test_get_listening_test_strips_transcript_and_preserves_audio_url(
    client: TestClient, admin_token: str
) -> None:
    """Public GET /api/tests/{id} strips Listening transcript while keeping audio_url."""
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    create_res = client.post(
        "/api/tests/",
        json={
            "slug": "public-transcript-strip-test",
            "title": "Public Transcript Strip Test",
            "skill_type": "listening",
            "category": "Part 1",
            "content": {
                "audio_url": "https://cdn.example.com/audio/part1.mp3",
                "transcript": ["Speaker A: The secret answer is double."],
                "questions": [
                    {
                        "id": "1",
                        "number": 1,
                        "type": "gap_filling",
                        "prompt": "Room type: _____",
                        "correct_answer": "double",
                    }
                ],
            },
        },
        headers=admin_headers,
    )
    assert create_res.status_code == 201
    assert create_res.json()["content"]["transcript"] == ["Speaker A: The secret answer is double."]

    test_id = create_res.json()["id"]
    public_res = client.get(f"/api/tests/{test_id}")
    assert public_res.status_code == 200
    public_content = public_res.json()["content"]
    assert public_content["audio_url"] == "https://cdn.example.com/audio/part1.mp3"
    assert "transcript" not in public_content
    assert "correct_answer" not in public_content["questions"][0]
