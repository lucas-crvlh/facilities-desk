"""cria tabela chamado_anexos

Revision ID: d4f2a9c8b731
Revises: 5cfb0e78ecfc
Create Date: 2026-06-02 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'd4f2a9c8b731'
down_revision: Union[str, Sequence[str], None] = '5cfb0e78ecfc'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'chamado_anexos',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('chamado_id', sa.Integer(), nullable=False),
        sa.Column('url', sa.String(), nullable=False),
        sa.Column('filename', sa.String(), nullable=False),
        sa.Column('nome_original', sa.String(), nullable=True),
        sa.Column('mime_type', sa.String(), nullable=False),
        sa.Column('tamanho_kb', sa.Integer(), nullable=False),
        sa.Column('origem', sa.String(), nullable=False),
        sa.Column('criado_em', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['chamado_id'], ['chamados.id']),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_chamado_anexos_id'), 'chamado_anexos', ['id'], unique=False)
    op.create_index(op.f('ix_chamado_anexos_chamado_id'), 'chamado_anexos', ['chamado_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_chamado_anexos_chamado_id'), table_name='chamado_anexos')
    op.drop_index(op.f('ix_chamado_anexos_id'), table_name='chamado_anexos')
    op.drop_table('chamado_anexos')
