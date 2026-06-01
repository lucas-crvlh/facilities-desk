"""hierarquia_ambientes

Revision ID: 5cfb0e78ecfc
Revises: af22e3af8980
Create Date: 2026-05-27 18:14:08.254106

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '5cfb0e78ecfc'
down_revision: Union[str, Sequence[str], None] = 'af22e3af8980'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Detectado pelo Alembic
    op.alter_column('checklist_items', 'descricao',
               existing_type=sa.VARCHAR(),
               nullable=False)

    # Manual — novos campos de hierarquia em ambientes
    op.add_column('ambientes', sa.Column('predio', sa.String(), nullable=True))
    op.add_column('ambientes', sa.Column('andar',  sa.String(), nullable=True))
    op.add_column('ambientes', sa.Column('setor',  sa.String(), nullable=True))
    op.add_column('ambientes', sa.Column('area',   sa.String(), nullable=True))


def downgrade() -> None:
    op.drop_column('ambientes', 'area')
    op.drop_column('ambientes', 'setor')
    op.drop_column('ambientes', 'andar')
    op.drop_column('ambientes', 'predio')
    op.alter_column('checklist_items', 'descricao',
               existing_type=sa.VARCHAR(),
               nullable=True)