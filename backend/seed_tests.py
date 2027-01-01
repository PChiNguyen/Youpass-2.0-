import json
from pathlib import Path
from typing import Any

from dotenv import load_dotenv

# 1. Load .env BEFORE importing database modules
load_dotenv()

from db.models.rubric_doc import RubricDoc  # noqa: F401
from db.models.submission import Submission  # noqa: F401
from db.models.test import Test
from db.models.user import User  # noqa: F401 - register SQLAlchemy relationship mappers
from db.session import Sessionlocal
from repo.test_repo import TestRepo
from schemas.test_schemas import TestCreate
from services.rubric_service import RubricService

DEFAULT_DATA_DIR = Path(__file__).resolve().parent / "data" / "tests"


def _load_records_from_file(file_path: Path) -> list[dict[str, Any]]:
    raw_text = file_path.read_text(encoding="utf-8").strip()
    if not raw_text:
        return []

    if file_path.suffix == ".jsonl":
        records: list[dict[str, Any]] = []
        for line_num, line in enumerate(raw_text.splitlines(), start=1):
            cleaned = line.strip()
            if not cleaned:
                continue
            item = json.loads(cleaned)
            if not isinstance(item, dict):
                raise ValueError(f"{file_path}:{line_num} must be a JSON object.")
            records.append(item)
        return records

    parsed = json.loads(raw_text)
    if isinstance(parsed, dict):
        if "slug" not in parsed:
            parsed["slug"] = file_path.stem
        return [parsed]
    if isinstance(parsed, list):
        return parsed

    raise ValueError(f"{file_path} must contain a JSON object or an array of objects.")


def import_tests_from_dir(data_dir: Path = DEFAULT_DATA_DIR) -> None:
    if not data_dir.exists():
        print(f"Data directory not found: {data_dir}")
        return

    files = sorted(
        p for p in data_dir.rglob("*") if p.is_file() and p.suffix in {".json", ".jsonl"}
    )
    if not files:
        print(f"No .json or .jsonl test files found under {data_dir}")
        return

    db = Sessionlocal()
    repo = TestRepo(db)
    created_count = 0
    updated_count = 0

    try:
        for file_path in files:
            records = _load_records_from_file(file_path)
            for item in records:
                payload = TestCreate.model_validate(item)
                if not payload.slug:
                    raise ValueError(f"Missing 'slug' in {file_path} for test '{payload.title}'.")

                # Adopt legacy rows backfilled with 'test-<uuid>' during B1 migration
                if repo.get_by_slug(payload.slug) is None:
                    legacy = (
                        db.query(Test)
                        .filter(Test.title == payload.title, Test.slug.startswith("test-"))
                        .first()
                    )
                    if legacy:
                        legacy.slug = payload.slug
                        db.flush()

                test_data = payload.model_dump()
                slug = test_data.pop("slug")
                record, created = repo.upsert_by_slug(slug=slug, **test_data)
                if created:
                    created_count += 1
                    print(f"Created: {record.slug} ({record.title})")
                else:
                    updated_count += 1
                    print(f"Updated: {record.slug} ({record.title})")

        seeded_rubrics = RubricService(db).seed_default_rubrics()
        print(
            f"Done! Created {created_count}, updated {updated_count} test(s); "
            f"seeded {len(seeded_rubrics)} default rubric document(s)."
        )
    except Exception as exc:
        db.rollback()
        print(f"Error importing tests: {exc}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    import_tests_from_dir()
