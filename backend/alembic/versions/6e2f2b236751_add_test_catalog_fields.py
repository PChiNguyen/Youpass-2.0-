"""add_test_catalog_fields

Revision ID: 6e2f2b236751
Revises: 9939ff754493
Create Date: 2026-12-04 23:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "6e2f2b236751"
down_revision: Union[str, None] = "9939ff754493"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("tests", sa.Column("slug", sa.String(length=255), nullable=True))
    op.add_column(
        "tests",
        sa.Column("is_published", sa.Boolean(), server_default=sa.true(), nullable=False),
    )
    op.add_column(
        "tests",
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
    )

    # Backfill existing rows before enforcing NOT NULL
    op.execute(
        "UPDATE tests SET slug = 'test-' || substr(CAST(id AS VARCHAR), 1, 12) "
        "WHERE slug IS NULL"
    )

    with op.batch_alter_table("tests") as batch_op:
        batch_op.alter_column("slug", existing_type=sa.String(length=255), nullable=False)

    op.create_index(op.f("ix_tests_slug"), "tests", ["slug"], unique=True)
    op.create_index(op.f("ix_tests_category"), "tests", ["category"], unique=False)
    op.create_index(op.f("ix_tests_is_published"), "tests", ["is_published"], unique=False)
    op.create_index(op.f("ix_tests_created_at"), "tests", ["created_at"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_tests_created_at"), table_name="tests")
    op.drop_index(op.f("ix_tests_is_published"), table_name="tests")
    op.drop_index(op.f("ix_tests_category"), table_name="tests")
    op.drop_index(op.f("ix_tests_slug"), table_name="tests")

    with op.batch_alter_table("tests") as batch_op:
        batch_op.drop_column("created_at")
        batch_op.drop_column("is_published")
        batch_op.drop_column("slug")