"""sprint2_atrasado_checklist_escalonamento

Revision ID: af22e3af8980
Revises: 22e4a10fd98f
Create Date: 2026-05-27 17:29:52.724070

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'af22e3af8980'
down_revision: Union[str, Sequence[str], None] = '22e4a10fd98f'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Detectado automaticamente — campos de escalonamento
    op.add_column('chamados', sa.Column('escalado_em',          sa.DateTime(), nullable=True))
    op.add_column('chamados', sa.Column('gestor_notificado',    sa.Boolean(),  nullable=True))
    op.add_column('chamados', sa.Column('gestor_notificado_em', sa.DateTime(), nullable=True))
    op.add_column('chamados', sa.Column('atraso_justificativa', sa.Text(),     nullable=True))
    op.add_column('chamados', sa.Column('novo_prazo',           sa.DateTime(), nullable=True))

    # Manual — campos novos do checklist
    op.add_column('checklist_items', sa.Column('criado_por',   sa.String(),   nullable=True))
    op.add_column('checklist_items', sa.Column('concluido_em', sa.DateTime(), nullable=True))

    # Manual — novo valor no Enum StatusChamado
    op.execute("ALTER TYPE statuschamado ADD VALUE IF NOT EXISTS 'atrasado'")


def downgrade() -> None:
    op.drop_column('checklist_items', 'concluido_em')
    op.drop_column('checklist_items', 'criado_por')
    op.drop_column('chamados', 'novo_prazo')
    op.drop_column('chamados', 'atraso_justificativa')
    op.drop_column('chamados', 'gestor_notificado_em')
    op.drop_column('chamados', 'gestor_notificado')
    op.drop_column('chamados', 'escalado_em')