"""convites_e_campos_usuario

Revision ID: 22e4a10fd98f
Revises: 330e62832a3a
Create Date: 2026-05-27 16:31:23.022067

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '22e4a10fd98f'
down_revision: Union[str, Sequence[str], None] = '330e62832a3a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'convites_usuario',
        sa.Column('id',           sa.Integer(),    nullable=False),
        sa.Column('tenant_id',    sa.Integer(),    nullable=False),
        sa.Column('email',        sa.String(),     nullable=False),
        sa.Column('nome',         sa.String(),     nullable=False),
        sa.Column('role',         sa.Enum('tecnico','gestor','admin','diretor', name='roleusuario'), nullable=False),
        sa.Column('departamento', sa.String(),     nullable=True),
        sa.Column('cargo',        sa.String(),     nullable=True),
        sa.Column('token',        sa.String(),     nullable=False),
        sa.Column('usado',        sa.Boolean(),    nullable=True),
        sa.Column('expira_em',    sa.DateTime(),   nullable=False),
        sa.Column('criado_por',   sa.Integer(),    nullable=False),
        sa.Column('criado_em',    sa.DateTime(),   nullable=True),
        sa.Column('usado_em',     sa.DateTime(),   nullable=True),
        sa.ForeignKeyConstraint(['criado_por'], ['usuarios.id']),
        sa.ForeignKeyConstraint(['tenant_id'],  ['tenants.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('token')
    )
    op.create_index('ix_convites_usuario_email', 'convites_usuario', ['email'])
    op.create_index('ix_convites_usuario_id',    'convites_usuario', ['id'])
    op.add_column('usuarios', sa.Column('departamento', sa.String(), nullable=True))
    op.add_column('usuarios', sa.Column('cargo',        sa.String(), nullable=True))


def downgrade() -> None:
    op.drop_column('usuarios', 'cargo')
    op.drop_column('usuarios', 'departamento')
    op.drop_index('ix_convites_usuario_id',    'convites_usuario')
    op.drop_index('ix_convites_usuario_email', 'convites_usuario')
    op.drop_table('convites_usuario')