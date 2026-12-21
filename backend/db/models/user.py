import uuid
from datetime import date
from typing import TYPE_CHECKING

from sqlalchemy import UUID, Date, Float, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from db.base import Base

if TYPE_CHECKING:
    from db.models.submission import Submission


class User(Base):
    __tablename__ = "users"

    # Core Identifiers
    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    full_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    role: Mapped[str] = mapped_column(
        String(20), default="student", server_default="student", nullable=False
    )

    # Nullable password to support Google OAuth users
    password: Mapped[str | None] = mapped_column(String(255), nullable=True)
    avatar_url: Mapped[str | None] = mapped_column(String(500), nullable=True)

    # Dashboard Goal Metrics
    target_overall: Mapped[float | None] = mapped_column(Float, nullable=True)
    target_reading: Mapped[float | None] = mapped_column(Float, nullable=True)
    target_listening: Mapped[float | None] = mapped_column(Float, nullable=True)
    target_writing: Mapped[float | None] = mapped_column(Float, nullable=True)
    target_speaking: Mapped[float | None] = mapped_column(Float, nullable=True)

    # Exam Date Countdown Widget
    exam_date: Mapped[date | None] = mapped_column(Date, nullable=True)

    # Relationships
    submissions: Mapped[list["Submission"]] = relationship(
        "Submission", back_populates="user", cascade="all, delete-orphan"
    )
