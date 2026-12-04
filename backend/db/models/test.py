import enum
import uuid
from datetime import UTC, datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import JSON, UUID, Boolean, DateTime, String, func, true
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from db.base import Base

if TYPE_CHECKING:
    from db.models.submission import Submission


# Python String Enum for IELTS Skill Types
class SkillType(enum.StrEnum):
    LISTENING = "listening"
    READING = "reading"
    WRITING = "writing"
    SPEAKING = "speaking"


class Test(Base):
    __tablename__ = "tests"
    __test__ = False

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    slug: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        index=True,
        nullable=False,
        default=lambda: f"test-{uuid.uuid4().hex[:12]}",
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)

    # Updated column using SQLEnum with Python SkillType
    skill_type: Mapped[SkillType] = mapped_column(
        SQLEnum(SkillType, native_enum=False, values_callable=lambda obj: [e.value for e in obj]),
        index=True,
        nullable=False,
    )

    category: Mapped[str | None] = mapped_column(String(100), index=True, nullable=True)
    is_published: Mapped[bool] = mapped_column(
        Boolean, default=True, server_default=true(), index=True, nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        server_default=func.now(),
        index=True,
        nullable=False,
    )

    content: Mapped[dict[str, Any]] = mapped_column(
        JSON().with_variant(JSONB, "postgresql"), nullable=False
    )

    submissions: Mapped[list["Submission"]] = relationship(
        "Submission", back_populates="test", cascade="all, delete-orphan"
    )
