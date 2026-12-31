"""add_writing_ai_and_rubrics

Revision ID: d4a91e8b3c12
Revises: c84f4b26664d
Create Date: 2026-12-30 21:30:00.000000

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "d4a91e8b3c12"
down_revision: Union[str, None] = "c84f4b26664d"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "submissions",
        sa.Column("status", sa.String(length=20), server_default="completed", nullable=False),
    )
    op.add_column(
        "submissions",
        sa.Column(
            "ai_feedback",
            sa.JSON().with_variant(postgresql.JSONB(astext_type=sa.Text()), "postgresql"),
            nullable=True,
        ),
    )
    op.create_index(op.f("ix_submissions_status"), "submissions", ["status"], unique=False)

    op.create_table(
        "rubric_documents",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("task_type", sa.String(length=20), server_default="both", nullable=False),
        sa.Column("doc_type", sa.String(length=30), server_default="guideline", nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("is_active", sa.Boolean(), server_default=sa.true(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_rubric_documents_task_type"), "rubric_documents", ["task_type"], unique=False
    )
    op.create_index(
        op.f("ix_rubric_documents_is_active"), "rubric_documents", ["is_active"], unique=False
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_rubric_documents_is_active"), table_name="rubric_documents")
    op.drop_index(op.f("ix_rubric_documents_task_type"), table_name="rubric_documents")
    op.drop_table("rubric_documents")
    op.drop_index(op.f("ix_submissions_status"), table_name="submissions")
    op.drop_column("submissions", "ai_feedback")
    op.drop_column("submissions", "status")