# services/submission_service.py
import base64
import binascii
import uuid
from typing import Any

from sqlalchemy.orm import Session

from core.exceptions import AppException, ResourceNotFoundError
from db.models.submission import Submission
from db.models.test import SkillType, Test
from repo.submission_repo import SubmissionRepo
from repo.test_repo import TestRepo
from schemas.submission_schemas import (
    BestScoreSummary,
    DashboardSubmissionsResponse,
    ErrorTypeSummary,
    QuestionErrorItem,
    SubmissionCreate,
    SubmissionDetailResponse,
    SubmissionHistoryItem,
    SubmissionReviewItem,
)
from schemas.writing_schemas import WritingSubmissionCreate
from services.ai_service import normalize_writing_image
from services.grading_service import GradingService


def _extract_questions(content: dict[str, Any] | None) -> list[dict[str, Any]]:
    if not isinstance(content, dict):
        return []
    raw_questions = content.get("questions")
    if not isinstance(raw_questions, list):
        return []
    return [q for q in raw_questions if isinstance(q, dict)]


def _parse_question_number(q: dict[str, Any]) -> int | None:
    raw_num = q.get("number")
    return raw_num if isinstance(raw_num, int) and not isinstance(raw_num, bool) else None


def build_review_items(test: Test, user_answers: dict[str, Any]) -> list[SubmissionReviewItem]:
    """Builds per-question review items comparing user answers against stored answer keys."""
    items: list[SubmissionReviewItem] = []
    content = test.content if isinstance(test.content, dict) else None
    for q in _extract_questions(content):
        q_id = q.get("id")
        if q_id is None:
            continue

        raw_q_type = q.get("type")
        q_type = str(raw_q_type) if raw_q_type is not None else None
        raw_user_val = user_answers[q_id] if q_id in user_answers else user_answers.get(str(q_id))
        correct_raw = q.get("correct_answer")

        items.append(
            SubmissionReviewItem(
                question_id=str(q_id),
                question_number=_parse_question_number(q),
                question_type=q_type,
                prompt=str(q.get("prompt") or q.get("text") or ""),
                user_answer=GradingService.format_answer(raw_user_val),
                correct_answer=GradingService.format_answer(correct_raw),
                is_correct=GradingService.is_correct(raw_user_val, correct_raw, q_type),
            )
        )
    return items


def _to_submission_detail(submission: Submission, test: Test | None) -> SubmissionDetailResponse:
    user_answers = submission.user_answers if isinstance(submission.user_answers, dict) else {}
    review_items = (
        build_review_items(test, user_answers)
        if test and test.skill_type in (SkillType.READING, SkillType.LISTENING)
        else []
    )
    return SubmissionDetailResponse(
        id=submission.id,
        user_id=submission.user_id,
        test_id=submission.test_id,
        user_answers=user_answers,
        raw_score=submission.raw_score,
        achieved_band=submission.achieved_band,
        status=submission.status,
        ai_feedback=submission.ai_feedback,
        submitted_at=submission.submitted_at,
        review_items=review_items,
    )


def _decode_and_normalize_task1_image(image_base64: str) -> bytes:
    cleaned = image_base64.strip()
    if cleaned.startswith("data:"):
        _, _, cleaned = cleaned.partition(",")
    try:
        raw_bytes = base64.b64decode(cleaned, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise AppException(message="Invalid base64 image payload.") from exc

    webp_bytes, _ = normalize_writing_image(raw_bytes)
    return webp_bytes


def _collect_submission_errors(
    sub: Submission,
    test_title: str,
    skill: SkillType,
    category: str | None,
    questions: list[dict[str, Any]],
    errors: list[QuestionErrorItem],
    summary_counts: dict[tuple[SkillType, str], list[int]],
) -> None:
    user_answers = sub.user_answers if isinstance(sub.user_answers, dict) else {}

    for q in questions:
        q_id = q.get("id")
        if q_id is None:
            continue

        q_type = str(q.get("type") or "unknown")
        correct_raw = q.get("correct_answer")
        correct_norm = GradingService.normalize_answer(correct_raw, q_type)
        if not correct_norm:
            continue

        raw_user_val = user_answers[q_id] if q_id in user_answers else user_answers.get(str(q_id))
        user_norm = GradingService.normalize_answer(raw_user_val, q_type)

        bucket = summary_counts.setdefault((skill, q_type), [0, 0])
        bucket[1] += 1

        if user_norm != correct_norm:
            bucket[0] += 1
            errors.append(
                QuestionErrorItem(
                    submission_id=sub.id,
                    test_id=sub.test_id,
                    test_title=test_title,
                    skill_type=skill,
                    category=category,
                    question_id=str(q_id),
                    question_number=_parse_question_number(q),
                    question_type=q_type,
                    prompt=str(q.get("prompt") or q.get("text") or ""),
                    user_answer=GradingService.format_answer(raw_user_val),
                    correct_answer=GradingService.format_answer(correct_raw),
                    submitted_at=sub.submitted_at,
                )
            )


class SubmissionService:
    def __init__(self, db_session: Session):
        self.submission_repo = SubmissionRepo(db_session)
        self.test_repo = TestRepo(db_session)

    def _create_submission_with_test(
        self, user_id: uuid.UUID, submission_info: SubmissionCreate
    ) -> tuple[Submission, Test]:
        test = self.test_repo.get_by_id(submission_info.test_id)
        if not test or not test.is_published:
            raise ResourceNotFoundError(
                message=f"Test with ID '{submission_info.test_id}' not found."
            )

        content = test.content if isinstance(test.content, dict) else None
        questions = _extract_questions(content)
        raw_score = GradingService.calculate_raw_score(questions, submission_info.user_answers)
        achieved_band = GradingService.convert_raw_to_band(
            raw_score,
            test.skill_type,
            total_questions=len(questions),
        )

        submission = self.submission_repo.create(
            user_id=user_id,
            test_id=submission_info.test_id,
            user_answers=submission_info.user_answers,
            raw_score=raw_score,
            achieved_band=achieved_band,
        )
        return submission, test

    def create_submission(
        self, user_id: uuid.UUID, submission_info: SubmissionCreate
    ) -> Submission:
        """Grades user answers automatically and stores the test submission."""
        submission, _ = self._create_submission_with_test(user_id, submission_info)
        return submission

    def create_submission_detail(
        self, user_id: uuid.UUID, submission_info: SubmissionCreate
    ) -> SubmissionDetailResponse:
        """Grades user answers, persists submission, and returns per-question review items."""
        submission, test = self._create_submission_with_test(user_id, submission_info)
        return _to_submission_detail(submission, test)

    def get_submission_for_user(self, submission_id: uuid.UUID, user_id: uuid.UUID) -> Submission:
        """Retrieves a submission owned by the given user or raises ResourceNotFoundError."""
        submission = self.submission_repo.get_by_id(submission_id)
        if not submission or submission.user_id != user_id:
            raise ResourceNotFoundError(message=f"Submission with ID '{submission_id}' not found.")
        return submission

    def get_submission_detail_for_user(
        self, submission_id: uuid.UUID, user_id: uuid.UUID
    ) -> SubmissionDetailResponse:
        """Retrieves an owned submission along with per-question review items."""
        submission = self.get_submission_for_user(submission_id, user_id)
        test = self.test_repo.get_by_id(submission.test_id)
        return _to_submission_detail(submission, test)

    def get_user_submissions(
        self, user_id: uuid.UUID, skip: int = 0, limit: int = 100
    ) -> list[Submission]:
        """Retrieves all submissions made by a specific user."""
        return self.submission_repo.get_by_user_id(user_id, skip=skip, limit=limit)

    def get_best_scores_for_user(self, user_id: uuid.UUID) -> dict[uuid.UUID, BestScoreSummary]:
        """Returns best achieved band and raw score per test_id for catalog completion badges."""
        aggregated = self.submission_repo.get_best_scores_by_user_id(user_id)
        return {
            test_id: BestScoreSummary(best_band=best_band, best_raw_score=best_raw_score)
            for test_id, (best_band, best_raw_score) in aggregated.items()
        }

    def get_dashboard_data(self, user_id: uuid.UUID) -> DashboardSubmissionsResponse:
        """Aggregates submission history and Reading/Listening errors from latest attempts."""
        rows = self.submission_repo.get_dashboard_rows(user_id)
        distinct_test_ids = {sub.test_id for sub, _, _, _ in rows}
        contents_by_test_id = self.test_repo.get_contents_by_ids(distinct_test_ids)

        history: list[SubmissionHistoryItem] = []
        errors: list[QuestionErrorItem] = []
        summary_counts: dict[tuple[SkillType, str], list[int]] = {}
        seen_error_test_ids: set[uuid.UUID] = set()

        for sub, test_title, raw_skill, category in rows:
            skill = SkillType(raw_skill)
            questions = _extract_questions(contents_by_test_id.get(sub.test_id))
            history.append(
                SubmissionHistoryItem(
                    id=sub.id,
                    test_id=sub.test_id,
                    test_title=test_title,
                    skill_type=skill,
                    category=category,
                    status=sub.status,
                    raw_score=sub.raw_score,
                    total_questions=len(questions),
                    achieved_band=sub.achieved_band,
                    submitted_at=sub.submitted_at,
                )
            )

            if (
                skill in (SkillType.READING, SkillType.LISTENING)
                and sub.test_id not in seen_error_test_ids
            ):
                seen_error_test_ids.add(sub.test_id)
                _collect_submission_errors(
                    sub=sub,
                    test_title=test_title,
                    skill=skill,
                    category=category,
                    questions=questions,
                    errors=errors,
                    summary_counts=summary_counts,
                )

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

    def create_writing_submission(
        self,
        user_id: uuid.UUID,
        payload: WritingSubmissionCreate,
    ) -> tuple[Submission, bytes | None]:
        """Validates a Writing essay + optional Task 1 image and creates a pending Submission."""
        test = self.test_repo.get_by_id(payload.test_id)
        if not test or not test.is_published:
            raise ResourceNotFoundError(message=f"Test with ID '{payload.test_id}' not found.")
        if test.skill_type != SkillType.WRITING:
            raise AppException(message="Selected test is not an IELTS Writing task.")

        essay_clean = payload.essay.strip()
        word_count = len(essay_clean.split())
        if word_count < 15:
            raise AppException(message="Please write at least 15 words before submitting.")

        if payload.image_base64 and payload.task_type != "task1":
            raise AppException(message="Chart images are only supported for Writing Task 1.")

        normalized_image = (
            _decode_and_normalize_task1_image(payload.image_base64)
            if payload.image_base64
            else None
        )

        user_answers: dict[str, Any] = {
            "task_type": payload.task_type,
            "prompt": payload.prompt.strip(),
            "essay": essay_clean,
            "word_count": word_count,
            "target_band": payload.target_band,
            "has_image": normalized_image is not None,
        }
        submission = self.submission_repo.create(
            user_id=user_id,
            test_id=test.id,
            user_answers=user_answers,
            raw_score=None,
            achieved_band=None,
            status="pending",
            ai_feedback=None,
        )
        return submission, normalized_image

    def mark_submission_failed(self, submission_id: uuid.UUID, reason: str) -> None:
        submission = self.submission_repo.get_by_id(submission_id)
        if not submission:
            return
        submission.status = "failed"
        submission.ai_feedback = {"error": reason}
        self.submission_repo.db.commit()

    def get_test_submissions(
        self, test_id: uuid.UUID, skip: int = 0, limit: int = 100
    ) -> list[Submission]:
        """Retrieves all submissions associated with a specific test."""
        test = self.test_repo.get_by_id(test_id)
        if not test:
            raise ResourceNotFoundError(message=f"Test with ID '{test_id}' not found.")
        return self.submission_repo.get_by_test_id(test_id, skip=skip, limit=limit)

    def delete_submission_for_user(self, submission_id: uuid.UUID, user_id: uuid.UUID) -> bool:
        """Deletes a submission owned by the given user or raises ResourceNotFoundError."""
        submission = self.get_submission_for_user(submission_id, user_id)
        return self.submission_repo.delete(submission.id)
