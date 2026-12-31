import json
from pathlib import Path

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


def test_test_create_valid_multi_passage_structure():
    test_item = TestCreate(
        slug="multi-passage-sample",
        title="Multi-Passage Sample",
        skill_type=SkillType.READING,
        category="Full Test",
        content={
            "passages": [
                {"id": "p1", "label": "Passage 1", "title": "First", "paragraphs": ["P1 text"]},
                {"id": "p2", "label": "Passage 2", "title": "Second", "paragraphs": ["P2 text"]},
            ],
            "question_groups": [
                {
                    "id": "g1",
                    "passage_id": "p1",
                    "title": "Questions 1",
                    "type": "true_false_not_given",
                    "question_ids": ["1"],
                },
                {
                    "id": "g2",
                    "passage_id": "p2",
                    "title": "Questions 2",
                    "type": "multiple_choice",
                    "question_ids": ["2"],
                },
            ],
            "questions": [
                {"id": "1", "number": 1, "correct_answer": "TRUE"},
                {"id": "2", "number": 2, "correct_answer": "A"},
            ],
        },
    )
    assert test_item.content.passages is not None
    assert len(test_item.content.passages) == 2


def test_test_create_rejects_both_passage_and_passages():
    with pytest.raises(ValidationError, match="either 'passage' or 'passages'"):
        TestCreate(
            title="Ambiguous Passage Test",
            skill_type=SkillType.READING,
            content={
                "passage": {"title": "Single", "paragraphs": ["Text"]},
                "passages": [{"id": "p1", "title": "Multi", "paragraphs": ["Text"]}],
                "questions": [],
            },
        )


def test_test_create_rejects_missing_or_unknown_passage_id():
    with pytest.raises(ValidationError, match="must define 'passage_id'"):
        TestCreate(
            title="Missing Passage Link",
            skill_type=SkillType.READING,
            content={
                "passages": [{"id": "p1", "title": "Passage 1", "paragraphs": ["Text"]}],
                "question_groups": [
                    {
                        "id": "g1",
                        "title": "Questions 1",
                        "type": "gap_filling",
                        "question_ids": ["1"],
                    }
                ],
                "questions": [{"id": "1", "prompt": "Q1"}],
            },
        )

    with pytest.raises(ValidationError, match="unknown passage_id 'p99'"):
        TestCreate(
            title="Unknown Passage Link",
            skill_type=SkillType.READING,
            content={
                "passages": [{"id": "p1", "title": "Passage 1", "paragraphs": ["Text"]}],
                "question_groups": [
                    {
                        "id": "g1",
                        "passage_id": "p99",
                        "title": "Questions 1",
                        "type": "gap_filling",
                        "question_ids": ["1"],
                    }
                ],
                "questions": [{"id": "1", "prompt": "Q1"}],
            },
        )


def test_seed_data_files_validate_against_schema():
    data_dir = Path(__file__).resolve().parents[2] / "data" / "tests"
    json_files = sorted(data_dir.rglob("*.json"))
    assert len(json_files) >= 5

    for file_path in json_files:
        payload = json.loads(file_path.read_text(encoding="utf-8"))
        validated = TestCreate.model_validate(payload)
        if validated.slug == "full-reading-simulation-01":
            assert validated.category == "Full Test"
            assert validated.content.passages is not None
            assert len(validated.content.passages) == 3
            assert len(validated.content.questions) == 40


def test_test_create_validates_audio_url() -> None:
    for valid_url in [
        None,
        "",
        "   ",
        "/audio/sample-hotel.wav",
        "https://cdn.example.com/audio/part1.mp3",
    ]:
        item = TestCreate(
            title="Valid Audio URL",
            skill_type=SkillType.LISTENING,
            content={"audio_url": valid_url, "questions": []},
        )
        assert item.content is not None

    for bad_url in [
        "javascript:alert(1)",
        "frontend/public/audio/test.mp3",
        "//evil.com/audio.mp3",
        "https://",
    ]:
        with pytest.raises(ValidationError, match="audio_url"):
            TestCreate(
                title="Invalid Audio URL",
                skill_type=SkillType.LISTENING,
                content={"audio_url": bad_url, "questions": []},
            )


def test_writing_seed_and_rubric_files_valid() -> None:
    tests_dir = Path(__file__).resolve().parents[2] / "data" / "tests" / "writing"
    writing_files = {p.stem for p in tests_dir.glob("*.json")}
    assert {
        "custom-writing-task-1",
        "custom-writing-task-2",
        "task1-renewable-energy-chart",
        "task2-remote-work-cities",
    }.issubset(writing_files)

    rubrics_dir = Path(__file__).resolve().parents[2] / "data" / "rubrics" / "writing"
    rubric_files = sorted(rubrics_dir.glob("*.md"))
    assert len(rubric_files) >= 2
    total_chars = sum(len(p.read_text(encoding="utf-8")) for p in rubric_files)
    assert 500 <= total_chars <= 25_000
