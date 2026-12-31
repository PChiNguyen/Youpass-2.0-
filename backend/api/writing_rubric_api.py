import uuid

from fastapi import APIRouter, Depends, File, Form, UploadFile, status
from sqlalchemy.orm import Session

from api.deps import require_admin
from db.models.rubric_doc import RubricDoc
from db.models.user import User
from db.session import get_db
from schemas.writing_schemas import (
    RubricDocCreate,
    RubricDocResponse,
    RubricDocType,
    RubricDocUpdate,
    RubricTaskType,
)
from services.rubric_service import MAX_RUBRIC_UPLOAD_BYTES, RubricService

router = APIRouter()


@router.get("/", response_model=list[RubricDocResponse])
def list_rubrics(
    task_type: RubricTaskType | None = None,
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_admin),
) -> list[RubricDoc]:
    """Lists all AI rubric and calibration documents (admin only)."""
    return RubricService(db).list_docs(task_type=task_type)


@router.post("/", response_model=RubricDocResponse, status_code=status.HTTP_201_CREATED)
def create_rubric(
    doc_in: RubricDocCreate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_admin),
) -> RubricDoc:
    """Creates a rubric or few-shot calibration document from text (admin only)."""
    return RubricService(db).create_doc(doc_in)


@router.post(
    "/upload",
    response_model=RubricDocResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_rubric_file(
    file: UploadFile = File(...),
    task_type: RubricTaskType = Form("both"),
    doc_type: RubricDocType = Form("guideline"),
    title: str | None = Form(None),
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_admin),
) -> RubricDoc:
    """Uploads a .txt or .md rubric/calibration document (admin only)."""
    raw_bytes = await file.read(MAX_RUBRIC_UPLOAD_BYTES + 1)
    return RubricService(db).create_doc_from_upload(
        filename=file.filename,
        raw_bytes=raw_bytes,
        task_type=task_type,
        doc_type=doc_type,
        title=title,
    )


@router.post("/seed-defaults", response_model=list[RubricDocResponse])
def seed_default_rubrics(
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_admin),
) -> list[RubricDoc]:
    """Imports default IELTS Writing descriptor files into DB if missing (admin only)."""
    return RubricService(db).seed_default_rubrics()


@router.patch("/{doc_id}", response_model=RubricDocResponse)
def update_rubric(
    doc_id: uuid.UUID,
    doc_in: RubricDocUpdate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_admin),
) -> RubricDoc:
    """Updates or toggles an active rubric document (admin only)."""
    return RubricService(db).update_doc(doc_id, doc_in)


@router.delete("/{doc_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_rubric(
    doc_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_admin),
) -> None:
    """Deletes a rubric document (admin only)."""
    RubricService(db).delete_doc(doc_id)
