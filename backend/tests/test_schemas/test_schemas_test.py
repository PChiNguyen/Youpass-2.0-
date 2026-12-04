import pytest
from pydantic import ValidationError

from db.models.test import SkillType
from schemas.test_schemas import TestCreate


def test_test_create_valid_enum():
    test_item = TestCreate(
        slug="ielts-reading-test-1",
        title="IELTS Reading Test 1",
        skill_type=SkillType.READING,
        content={"questions": [{"id": "q1", "text": "What is AI?"}]},
    )
    assert test_item.skill_type == SkillType.READING
    assert test_item.skill_type.value == "reading"
    assert test_item.slug == "ielts-reading-test-1"
    assert test_item.is_published is True


def test_test_create_invalid_skill_type():
    with pytest.raises(ValidationError):
        TestCreate(title="Math Test", skill_type="invalid_skill", content={})


def test_test_create_rejects_invalid_slug():
    with pytest.raises(ValidationError):
        TestCreate(
            slug="Invalid Slug With Spaces!",
            title="IELTS Reading Test 1",
            skill_type=SkillType.READING,
            content={"questions": []},
        )


def test_test_create_rejects_duplicate_question_ids():
    with pytest.raises(ValidationError, match="Duplicate question id"):
        TestCreate(
            title="Duplicate IDs Test",
            skill_type=SkillType.READING,
            content={
                "questions": [
                    {"id": "q1", "prompt": "First"},
                    {"id": "q1", "prompt": "Duplicate"},
                ]
            },
        )


def test_test_create_rejects_unknown_group_question_id():
    with pytest.raises(ValidationError, match="references unknown question_id"):
        TestCreate(
            title="Bad Group Reference Test",
            skill_type=SkillType.READING,
            content={
                "question_groups": [
                    {
                        "id": "g1",
                        "title": "Questions 1 - 2",
                        "type": "true_false_not_given",
                        "question_ids": ["1", "99"],
                    }
                ],
                "questions": [{"id": "1", "prompt": "Sample"}],
            },
        )
