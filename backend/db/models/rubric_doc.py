import uuid
from datetime import UTC, datetime

from sqlalchemy import UUID, Boolean, DateTime, String, Text, func, true
from sqlalchemy.orm import Mapped, mapped_column

from db.base import Base


class RubricDoc(Base):
    __tablename__ = "rubric_documents"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    task_type: Mapped[str] = mapped_column(
        String(20), default="both", server_default="both", index=True, nullable=False
    )
    doc_type: Mapped[str] = mapped_column(
        String(30), default="guideline", server_default="guideline", nullable=False
    )
    content: Mapped[str] = mapped_column(Text, nullable=False)
    is_active: Mapped[bool] = mapped_column(
        Boolean, default=True, server_default=true(), index=True, nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        server_default=func.now(),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        onupdate=lambda: datetime.now(UTC),
        server_default=func.now(),
        nullable=False,
    )
