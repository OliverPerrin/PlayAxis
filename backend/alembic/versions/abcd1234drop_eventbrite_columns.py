"""drop eventbrite token columns

Revision ID: abcd1234drop
Revises: 98e7bd8fc190
Create Date: 2025-09-12 00:00:00.000000

"""

import contextlib
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "abcd1234drop"
down_revision: str | None = "98e7bd8fc190"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    with op.batch_alter_table("users") as batch_op:
        for name in ["eventbrite_access_token", "eventbrite_refresh_token"]:
            with contextlib.suppress(Exception):
                batch_op.drop_column(name)


def downgrade() -> None:
    # Recreate columns (nullable) for rollback
    with op.batch_alter_table("users") as batch_op:
        batch_op.add_column(
            sa.Column("eventbrite_access_token", sa.String(), nullable=True)
        )
        batch_op.add_column(
            sa.Column("eventbrite_refresh_token", sa.String(), nullable=True)
        )
