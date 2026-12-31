import uuid
from typing import Literal

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from core.exceptions import DatabaseValidationError, ResourceNotFoundError
from db.models.rubric_doc import RubricDoc


class RubricRepo:
    def __init__(self, db: Session):
        self.db = db

    def create(self, **kwargs) -> RubricDoc:
        """Creates a new rubric or calibration document."""
        try:
            doc = RubricDoc(**kwargs)
            self.db.add(doc)
            self.db.commit()
            self.db.refresh(doc)
            return doc
        except SQLAlchemyError as exc:
            self.db.rollback()
            raise DatabaseValidationError(
                message=f"Failed to create rubric document: {exc!s}"
            ) from exc

    def get_by_id(self, doc_id: uuid.UUID) -> RubricDoc | None:
        return self.db.query(RubricDoc).filter(RubricDoc.id == doc_id).first()

    def get_by_title(self, title: str) -> RubricDoc | None:
        return self.db.query(RubricDoc).filter(RubricDoc.title == title).first()

    def list_all(self, task_type: str | None = None, active_only: bool = False) -> list[RubricDoc]:
        query = self.db.query(RubricDoc)
        if task_type:
            query = query.filter(RubricDoc.task_type == task_type)
        if active_only:
            query = query.filter(RubricDoc.is_active.is_(True))
        return query.order_by(RubricDoc.updated_at.desc(), RubricDoc.id.asc()).all()

    def get_active_for_task(self, task_type: Literal["task1", "task2"]) -> list[RubricDoc]:
        """Returns active rubric docs matching the task type or shared ('both')."""
        return (
            self.db.query(RubricDoc)
            .filter(RubricDoc.is_active.is_(True))
            .filter(RubricDoc.task_type.in_([task_type, "both"]))
            .order_by(RubricDoc.created_at.asc(), RubricDoc.id.asc())
            .all()
        )

    def update(self, doc_id: uuid.UUID, **kwargs) -> RubricDoc:
        doc = self.get_by_id(doc_id)
        if not doc:
            raise ResourceNotFoundError(message=f"Rubric document '{doc_id}' not found.")

        for key, value in kwargs.items():
            if hasattr(doc, key) and value is not None:
                setattr(doc, key, value)

        try:
            self.db.commit()
            self.db.refresh(doc)
            return doc
        except SQLAlchemyError as exc:
            self.db.rollback()
            raise DatabaseValidationError(
                message=f"Failed to update rubric document: {exc!s}"
            ) from exc

    def delete(self, doc_id: uuid.UUID) -> bool:
        doc = self.get_by_id(doc_id)
        if not doc:
            raise ResourceNotFoundError(message=f"Rubric document '{doc_id}' not found.")

        try:
            self.db.delete(doc)
            self.db.commit()
            return True
        except SQLAlchemyError as exc:
            self.db.rollback()
            raise DatabaseValidationError(
                message=f"Failed to delete rubric document: {exc!s}"
            ) from exc
