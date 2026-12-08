from fastapi.testclient import TestClient


def test_critical_reading_mvp_flow(client: TestClient):
    """End-to-end API flow: register -> login -> create/fetch test -> submit -> verify grade."""
    # 1. Register student
    reg_res = client.post(
        "/api/auth/register",
        json={
            "email": "e2e_student@example.com",
            "password": "strongpassword123",
            "full_name": "E2E Student",
        },
    )
    assert reg_res.status_code == 201

    # 2. Login via JSON contract
    login_res = client.post(
        "/api/auth/login",
        json={"email": "e2e_student@example.com", "password": "strongpassword123"},
    )
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 3. Seed a reading test via API
    create_test_res = client.post(
        "/api/tests/",
        headers=headers,
        json={
            "title": "Bees on guard E2E",
            "skill_type": "reading",
            "category": "Passage 1",
            "content": {
                "questions": [
                    {
                        "id": "1",
                        "number": 1,
                        "type": "true_false_not_given",
                        "correct_answer": "FALSE",
                    },
                    {"id": "2", "number": 2, "type": "gap_filling", "correct_answer": "maize"},
                ]
            },
        },
    )
    assert create_test_res.status_code == 201
    test_id = create_test_res.json()["id"]

    # 4. Browse Reading catalog & open test detail (public endpoints)
    list_res = client.get("/api/tests/?skill_type=reading")
    assert list_res.status_code == 200
    assert any(item["id"] == test_id for item in list_res.json()["items"])

    detail_res = client.get(f"/api/tests/{test_id}")
    assert detail_res.status_code == 200

    # 5. Submit answers & verify drill grading (raw_score only, achieved_band is None)
    submit_res = client.post(
        "/api/submissions/",
        headers=headers,
        json={"test_id": test_id, "user_answers": {"1": "FALSE", "2": "  MAIZE "}},
    )
    assert submit_res.status_code == 201
    submission = submit_res.json()
    assert submission["raw_score"] == 2.0
    assert submission["achieved_band"] is None

    # 6. Verify submission appears in /api/submissions/me
    history_res = client.get("/api/submissions/me", headers=headers)
    assert history_res.status_code == 200
    assert any(item["id"] == submission["id"] for item in history_res.json())


def test_full_reading_multi_passage_band_flow(client: TestClient):
    """End-to-end flow for a 3-passage, 40-question Full Reading Test returning an IELTS band."""
    client.post(
        "/api/auth/register",
        json={
            "email": "fulltest_student@example.com",
            "password": "strongpassword123",
            "full_name": "Full Test Student",
        },
    )
    login_res = client.post(
        "/api/auth/login",
        json={"email": "fulltest_student@example.com", "password": "strongpassword123"},
    )
    assert login_res.status_code == 200
    headers = {"Authorization": f"Bearer {login_res.json()['access_token']}"}

    questions = [
        {"id": str(i), "number": i, "type": "multiple_choice", "correct_answer": "A"}
        for i in range(1, 41)
    ]

    create_res = client.post(
        "/api/tests/",
        headers=headers,
        json={
            "slug": "full-reading-e2e-test",
            "title": "Full Reading Simulation E2E",
            "skill_type": "reading",
            "category": "Full Test",
            "content": {
                "meta": {"duration_minutes": 60},
                "passages": [
                    {"id": "p1", "label": "Passage 1", "title": "P1", "paragraphs": ["Text 1"]},
                    {"id": "p2", "label": "Passage 2", "title": "P2", "paragraphs": ["Text 2"]},
                    {"id": "p3", "label": "Passage 3", "title": "P3", "paragraphs": ["Text 3"]},
                ],
                "question_groups": [
                    {
                        "id": "g1",
                        "passage_id": "p1",
                        "title": "Questions 1 - 13",
                        "type": "multiple_choice",
                        "question_ids": [str(i) for i in range(1, 14)],
                    },
                    {
                        "id": "g2",
                        "passage_id": "p2",
                        "title": "Questions 14 - 26",
                        "type": "multiple_choice",
                        "question_ids": [str(i) for i in range(14, 27)],
                    },
                    {
                        "id": "g3",
                        "passage_id": "p3",
                        "title": "Questions 27 - 40",
                        "type": "multiple_choice",
                        "question_ids": [str(i) for i in range(27, 41)],
                    },
                ],
                "questions": questions,
            },
        },
    )
    assert create_res.status_code == 201, create_res.text
    test_id = create_res.json()["id"]

    # Verify catalog summary shows Full Test & question_count=40
    catalog_res = client.get("/api/tests/?skill_type=reading&category=Full%20Test")
    assert catalog_res.status_code == 200
    matching = [item for item in catalog_res.json()["items"] if item["id"] == test_id]
    assert len(matching) == 1
    assert matching[0]["question_count"] == 40

    # Verify detail endpoint returns 3 passages
    detail_res = client.get(f"/api/tests/{test_id}")
    assert detail_res.status_code == 200
    assert len(detail_res.json()["content"]["passages"]) == 3

    # Submit 35/40 correct answers -> Band 8.0
    user_answers = {str(i): "A" if i <= 35 else "B" for i in range(1, 41)}
    submit_res = client.post(
        "/api/submissions/",
        headers=headers,
        json={"test_id": test_id, "user_answers": user_answers},
    )
    assert submit_res.status_code == 201
    submission = submit_res.json()
    assert submission["raw_score"] == 35.0
    assert submission["achieved_band"] == 8.0
