"""add_triagem_to_statuschamado

Revision ID: 330e62832a3a
Revises: 7248ff499d9e
Create Date: 2026-05-27 16:11:00.620333

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '330e62832a3a'
down_revision: Union[str, Sequence[str], None] = '7248ff499d9e'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # PostgreSQL exige ALTER TYPE para adicionar valor em Enum existente
    op.execute("ALTER TYPE statuschamado ADD VALUE IF NOT EXISTS 'triagem'")

def downgrade() -> None:
    # PostgreSQL não suporta remover valor de Enum — apenas documentado
    pass