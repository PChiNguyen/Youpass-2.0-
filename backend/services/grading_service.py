from typing import Any


class GradingService:
    case_insensitive_match = True

    @classmethod
    def normalize_answer(cls, value: Any, question_type: str | None = None) -> str:
        """Normalizes single or multi-select answers for comparison."""
        if value is None:
            return ""

        if isinstance(value, list):
            tokens = [str(item).strip().lower() for item in value if str(item).strip()]
            return ",".join(sorted(tokens))

        text = str(value).strip().lower()
        if not text:
            return ""

        if question_type == "multiple_choice_many":
            tokens = [part.strip() for part in text.split(",") if part.strip()]
            return ",".join(sorted(tokens))

        return text

    @classmethod
    def _normalize_answer(cls, value: Any, question_type: str | None = None) -> str:
        return cls.normalize_answer(value, question_type)

    @classmethod
    def format_answer(cls, value: Any) -> str:
        """Formats string or list[str] answers for display in review and error logs."""
        if value is None:
            return ""
        if isinstance(value, list):
            return ", ".join(str(item).strip() for item in value if str(item).strip())
        return str(value).strip()

    @classmethod
    def is_correct(
        cls,
        user_answer: Any,
        correct_answer: Any,
        question_type: str | None = None,
    ) -> bool:
        """Returns True when a normalized user answer matches a non-empty answer key."""
        normalized_user = cls.normalize_answer(user_answer, question_type)
        normalized_correct = cls.normalize_answer(correct_answer, question_type)
        return bool(
            normalized_user and normalized_correct and normalized_user == normalized_correct
        )

    @classmethod
    def calculate_raw_score(
        cls, questions: list[dict[str, Any]], user_answers: dict[str, Any]
    ) -> float:
        """Compares user answers against correct answers in test content JSON."""
        correct_count = 0
        for q in questions:
            q_id = q.get("id")
            if q_id is None:
                continue

            q_type = q.get("type")
            raw_user_val = (
                user_answers[q_id] if q_id in user_answers else user_answers.get(str(q_id))
            )
            if cls.is_correct(raw_user_val, q.get("correct_answer"), q_type):
                correct_count += 1
        return float(correct_count)

    @classmethod
    def convert_raw_to_band(
        cls,
        raw_score: float,
        skill_type: str,
        total_questions: int = 40,
    ) -> float | None:
        """Converts raw score to IELTS band score for full (>= 40 question) tests; returns None for drills."""
        if skill_type not in ["reading", "listening"]:
            return 0.0

        if total_questions < 40:
            return None

        score_for_band = (
            raw_score if total_questions == 40 else (raw_score / total_questions) * 40.0
        )

        if score_for_band >= 39:
            return 9.0
        if score_for_band >= 37:
            return 8.5
        if score_for_band >= 35:
            return 8.0
        if score_for_band >= 33:
            return 7.5
        if score_for_band >= 30:
            return 7.0
        if score_for_band >= 27:
            return 6.5
        if score_for_band >= 23:
            return 6.0
        if score_for_band >= 19:
            return 5.5
        if score_for_band >= 15:
            return 5.0
        return 4.5
