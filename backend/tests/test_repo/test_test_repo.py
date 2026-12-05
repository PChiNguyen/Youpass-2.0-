# tests/test_repo/test_test_repo.py
import uuid

import pytest
from sqlalchemy.orm import Session

from core.exceptions import ConflictError, ResourceNotFoundError
from db.models.test import SkillType, Test
from repo.test_repo import TestRepo


def test_create_test_success(db_session: Session):
    """Tests creating a new IELTS exam entry."""
    repo = TestRepo(db_session)
    test_item = repo.create(
        slug="listening-mock-test-1",
        title="Listening Mock Test 1",
        skill_type=SkillType.LISTENING,
        content={"questions": []},
    )

    assert test_item.id is not None
    assert test_item.slug == "listening-mock-test-1"
    assert test_item.title == "Listening Mock Test 1"
    assert test_item.skill_type == SkillType.LISTENING


def test_create_test_duplicate_slug_raises_conflict(db_session: Session):
    """Tests that creating two tests with the same slug raises ConflictError."""
    repo = TestRepo(db_session)
    repo.create(
        slug="duplicate-slug",
        title="Original Test",
        skill_type=SkillType.READING,
        content={"questions": []},
    )

    with pytest.raises(ConflictError):
        repo.create(
            slug="duplicate-slug",
            title="Duplicate Test",
            skill_type=SkillType.READING,
            content={"questions": []},
        )


def test_upsert_by_slug_creates_and_updates(db_session: Session):
    """Tests idempotent upsert_by_slug inserts once and updates in place on repeat runs."""
    repo = TestRepo(db_session)

    created_test, created = repo.upsert_by_slug(
        slug="bees-on-guard",
        title="Bees on guard v1",
        skill_type=SkillType.READING,
        category="Passage 1",
        content={"questions": []},
    )
    assert created is True
    assert created_test.title == "Bees on guard v1"

    updated_test, created_again = repo.upsert_by_slug(
        slug="bees-on-guard",
        title="Bees on guard v2",
        skill_type=SkillType.READING,
        category="Passage 1",
        content={"questions": [{"id": "1"}]},
    )
    assert created_again is False
    assert updated_test.id == created_test.id
    assert updated_test.title == "Bees on guard v2"
    assert len(updated_test.content["questions"]) == 1


def test_get_all_tests_filtered_by_skill(db_session: Session, mock_test: Test):
    """Tests retrieving tests filtered by skill type using mock_test fixture."""
    repo = TestRepo(db_session)

    reading_tests = repo.get_all(skill_type=SkillType.READING)
    assert len(reading_tests) >= 1
    assert reading_tests[0].id == mock_test.id

    listening_tests = repo.get_all(skill_type=SkillType.LISTENING)
    assert len(listening_tests) == 0


def test_update_test_not_found_raises_exception(db_session: Session):
    """Tests updating a non-existent test record raises ResourceNotFoundError."""
    repo = TestRepo(db_session)

    with pytest.raises(ResourceNotFoundError):
        repo.update(uuid.uuid4(), title="Updated Non-existent Title")
