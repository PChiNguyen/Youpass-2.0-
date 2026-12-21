# tests/test_services/test_test_service.py
import uuid

import pytest
from sqlalchemy.orm import Session

from core.exceptions import ResourceNotFoundError
from db.models.test import SkillType, Test
from schemas.test_schemas import TestCreate
from services.test_service import TestService


def test_create_test_success(db_session: Session) -> None:
    """Tests creating an IELTS test through the service layer."""
    service = TestService(db_session)
    payload = TestCreate(
        title="Listening Test Practice 1",
        skill_type=SkillType.LISTENING,
        content={"questions": [{"id": "q1", "correct_answer": "B"}]},
    )
    test_obj = service.create_test(payload)

    assert test_obj.id is not None
    assert test_obj.title == "Listening Test Practice 1"
    assert test_obj.skill_type == SkillType.LISTENING


def test_get_test_by_id_success(db_session: Session, mock_test: Test) -> None:
    """Tests retrieving an existing test by ID."""
    service = TestService(db_session)
    test_obj = service.get_test_by_id(mock_test.id)
    assert test_obj.id == mock_test.id


def test_get_test_by_id_published_only_filters_drafts(db_session: Session) -> None:
    """Tests that published_only=True hides unpublished tests while admins can still access them."""
    service = TestService(db_session)
    draft = service.create_test(
        TestCreate(
            slug="service-draft-test",
            title="Draft Test",
            skill_type=SkillType.READING,
            is_published=False,
            content={"questions": [{"id": "1"}]},
        )
    )

    assert service.get_test_by_id(draft.id).id == draft.id

    with pytest.raises(ResourceNotFoundError):
        service.get_test_by_id(draft.id, published_only=True)


def test_get_test_not_found(db_session: Session) -> None:
    """Tests that retrieving a non-existent test raises ResourceNotFoundError."""
    service = TestService(db_session)
    with pytest.raises(ResourceNotFoundError):
        service.get_test_by_id(uuid.uuid4())
