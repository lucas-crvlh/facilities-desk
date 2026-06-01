from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Enum
from sqlalchemy.orm import relationship
from datetime import datetime
import secrets
import enum
from app.database import Base
from app.models.usuario import RoleUsuario


class ConviteUsuario(Base):
    """
    Representa um convite enviado pela empresa para um novo usuário.
    O usuário só consegue criar conta se tiver um convite válido.
    """
    __tablename__ = "convites_usuario"

    id           = Column(Integer, primary_key=True, index=True)
    tenant_id    = Column(Integer, ForeignKey("tenants.id"), nullable=False)
    email        = Column(String, nullable=False, index=True)
    nome         = Column(String, nullable=False)
    role         = Column(Enum(RoleUsuario), nullable=False)
    departamento = Column(String, nullable=True)
    cargo        = Column(String, nullable=True)

    # Token enviado no link do e-mail
    token        = Column(String, unique=True, nullable=False,
                          default=lambda: secrets.token_urlsafe(32))

    usado        = Column(Boolean, default=False)
    expira_em    = Column(DateTime, nullable=False)   # 7 dias após criação

    criado_por   = Column(Integer, ForeignKey("usuarios.id"), nullable=False)
    criado_em    = Column(DateTime, default=datetime.utcnow)
    usado_em     = Column(DateTime, nullable=True)

    criador      = relationship("Usuario", foreign_keys=[criado_por])