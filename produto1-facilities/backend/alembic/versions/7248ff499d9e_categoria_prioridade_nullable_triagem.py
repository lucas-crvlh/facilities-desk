"""categoria_prioridade_nullable_triagem

Revision ID: 7248ff499d9e
Revises: b9edc1ee11e1
Create Date: 2026-05-27 16:05:27.896656

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '7248ff499d9e'
down_revision: Union[str, Sequence[str], None] = 'b9edc1ee11e1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Adicionado pelo Alembic
    op.add_column('chamados', sa.Column('classificado_em', sa.DateTime(), nullable=True))
    op.add_column('chamados', sa.Column('classificado_por', sa.Integer(), nullable=True))
    op.create_foreign_key(None, 'chamados', 'usuarios', ['classificado_por'], ['id'])

    # Adicionado manualmente — Alembic não detecta nullable em Enum/Integer
    op.alter_column('chamados', 'categoria',   existing_type=sa.Enum('eletrica','hidraulica','climatizacao','mobiliario','estrutural','seguranca','outro', name='categoriachamado'), nullable=True)
    op.alter_column('chamados', 'prioridade',  existing_type=sa.Enum('baixa','media','alta','critica', name='prioridadechamado'), nullable=True)
    op.alter_column('chamados', 'sla_horas',   existing_type=sa.Integer(), nullable=True)
    op.alter_column('chamados', 'sla_vence_em',existing_type=sa.DateTime(), nullable=True)


def downgrade() -> None:
    op.alter_column('chamados', 'sla_vence_em',existing_type=sa.DateTime(), nullable=False)
    op.alter_column('chamados', 'sla_horas',   existing_type=sa.Integer(), nullable=False)
    op.alter_column('chamados', 'prioridade',  existing_type=sa.Enum('baixa','media','alta','critica', name='prioridadechamado'), nullable=False)
    op.alter_column('chamados', 'categoria',   existing_type=sa.Enum('eletrica','hidraulica','climatizacao','mobiliario','estrutural','seguranca','outro', name='categoriachamado'), nullable=False)

    op.drop_constraint(None, 'chamados', type_='foreignkey')
    op.drop_column('chamados', 'classificado_por')
    op.drop_column('chamados', 'classificado_em')
