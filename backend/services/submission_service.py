# services/submission_service.py
import uuid
from typing import Any

from sqlalchemy.orm import Session

from core.exceptions import ResourceNotFoundError
from db.models.submission import Submission
from db.models.test import SkillType, Test
from repo.submission_repo import SubmissionRepo
from repo.test_repo import TestRepo
from schemas.submission_schemas import (
    DashboardSubmissionsResponse,
    ErrorTypeSummary,
    QuestionErrorItem,
    SubmissionCreate,
    SubmissionHistoryItem,
)
from services.grading_service import GradingService


def _format_answer(value: Any) -> str:
    if value is None:
        return ""
    if isinstance(value, list):
        return ", ".join(str(item).strip() for item in value if str(item).strip())
    return str(value).strip()


def _extract_questions(test: Test) -> list[dict[str, Any]]:
    content = test.content if isinstance(test.content, dict) else {}
    raw_questions = content.get("questions")
    if not isinstance(raw_questions, list):
        return []
    return [q for q in raw_questions if isinstance(q, dict)]


def _collect_submission_errors(
    sub: Submission,
    test: Test,
    skill: SkillType,
    errors: list[QuestionErrorItem],
    summary_counts: dict[tuple[SkillType, str], list[int]],
) -> None:
    questions = _extract_questions(test)
    user_answers = sub.user_answers if isinstance(sub.user_answers, dict) else {}

    for q in questions:
        q_id = q.get("id")
        if q_id is None:
            continue

        q_type = str(q.get("type") or "unknown")
        correct_raw = q.get("correct_answer")
        correct_norm = GradingService._normalize_answer(correct_raw, q_type)
        if not correct_norm:
            continue

        raw_user_val = user_answers[q_id] if q_id in user_answers else user_answers.get(str(q_id))
        user_norm = GradingService._normalize_answer(raw_user_val, q_type)

        bucket = summary_counts.setdefault((skill, q_type), [0, 0])
        bucket[1] += 1

        if user_norm != correct_norm:
            bucket[0] += 1
            raw_num = q.get("number")
            q_num = raw_num if isinstance(raw_num, int) and not isinstance(raw_num, bool) else None
            errors.append(
                QuestionErrorItem(
                    submission_id=sub.id,
                    test_id=test.id,
                    test_title=test.title,
                    skill_type=skill,
                    category=test.category,
                    question_id=str(q_id),
                    question_number=q_num,
                    question_type=q_type,
                    prompt=str(q.get("prompt") or q.get("text") or ""),
                    user_answer=_format_answer(raw_user_val),
                    correct_answer=_format_answer(correct_raw),
                    submitted_at=sub.submitted_at,
                )
            )


class SubmissionService:
    def __init__(self, db_session: Session):
        self.submission_repo = SubmissionRepo(db_session)
        self.test_repo = TestRepo(db_session)

    def create_submission(
        self, user_id: uuid.UUID, submission_info: SubmissionCreate
    ) -> Submission:
        """Grades user answers automatically and stores the test submission."""
        test = self.test_repo.get_by_id(submission_info.test_id)
        if not test:
            raise ResourceNotFoundError(
                message=f"Test with ID '{submission_info.test_id}' not found."
            )

        questions = test.content.get("questions", []) if isinstance(test.content, dict) else []
        raw_score = GradingService.calculate_raw_score(questions, submission_info.user_answers)
        achieved_band = GradingService.convert_raw_to_band(
            raw_score,
            test.skill_type,
            total_questions=len(questions),
        )

        submission_data = {
            "user_id": user_id,
            "test_id": submission_info.test_id,
            "user_answers": submission_info.user_answers,
            "raw_score": raw_score,
            "achieved_band": achieved_band,
        }

        return self.submission_repo.create(**submission_data)

    def get_submission_by_id(self, submission_id: uuid.UUID) -> Submission:
        """Retrieves a submission by its unique ID."""
        submission = self.submission_repo.get_by_id(submission_id)
        if not submission:
            raise ResourceNotFoundError(message=f"Submission with ID '{submission_id}' not found.")
        return submission

    def get_user_submissions(
        self, user_id: uuid.UUID, skip: int = 0, limit: int = 100
    ) -> list[Submission]:
        """Retrieves all submissions made by a specific user."""
        return self.submission_repo.get_by_user_id(user_id, skip=skip, limit=limit)

    def get_dashboard_data(self, user_id: uuid.UUID) -> DashboardSubmissionsResponse:
        """Aggregates submission history and Reading/Listening errors from latest attempts."""
        submissions = self.submission_repo.get_by_user_id_with_test(user_id)
        history: list[SubmissionHistoryItem] = []
        errors: list[QuestionErrorItem] = []
        summary_counts: dict[tuple[SkillType, str], list[int]] = {}
        seen_error_test_ids: set[uuid.UUID] = set()

        for sub in submissions:
            test = sub.test
            if not test:
                continue

            skill = SkillType(test.skill_type)
            questions = _extract_questions(test)
            history.append(
                SubmissionHistoryItem(
                    id=sub.id,
                    test_id=test.id,
                    test_title=test.title,
                    skill_type=skill,
                    category=test.category,
                    raw_score=sub.raw_score,
                    total_questions=len(questions),
                    achieved_band=sub.achieved_band,
                    submitted_at=sub.submitted_at,
                )
            )

            if (
                skill in (SkillType.READING, SkillType.LISTENING)
                and test.id not in seen_error_test_ids
            ):
                seen_error_test_ids.add(test.id)
                _collect_submission_errors(sub, test, skill, errors, summary_counts)

        error_summary = sorted(
            [
                ErrorTypeSummary(
                    skill_type=skill,
                    question_type=q_type,
                    error_count=counts[0],
                    total_attempted=counts[1],
                )
                for (skill, q_type), counts in summary_counts.items()
                if counts[0] > 0
            ],
            key=lambda item: (-item.error_count, item.skill_type.value, item.question_type),
        )

        return DashboardSubmissionsResponse(
            history=history,
            error_summary=error_summary,
            errors=errors,
        )

    def get_test_submissions(
        self, test_id: uuid.UUID, skip: int = 0, limit: int = 100
    ) -> list[Submission]:
        """Retrieves all submissions associated with a specific test."""
        test = self.test_repo.get_by_id(test_id)
        if not test:
            raise ResourceNotFoundError(message=f"Test with ID '{test_id}' not found.")
        return self.submission_repo.get_by_test_id(test_id, skip=skip, limit=limit)

    def delete_submission(self, submission_id: uuid.UUID) -> bool:
        """Deletes a submission record by ID."""
        return self.submission_repo.delete(submission_id)
