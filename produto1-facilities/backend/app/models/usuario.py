from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Enum
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
import secrets
from app.database import Base


class RoleUsuario(str, enum.Enum):
    tecnico  = "tecnico"
    gestor   = "gestor"
    admin    = "admin"
    diretor  = "diretor"


class Usuario(Base):
    __tablename__ = "usuarios"

    id               = Column(Integer, primary_key=True, index=True)
    tenant_id        = Column(Integer, ForeignKey("tenants.id"))
    nome             = Column(String, nullable=False)
    email            = Column(String, unique=True, nullable=False)
    senha_hash       = Column(String, nullable=False)
    role             = Column(Enum(RoleUsuario), default=RoleUsuario.tecnico)
    ativo            = Column(Boolean, default=True)
    email_confirmado = Column(Boolean, default=False)
    token_confirmacao = Column(String, nullable=True)

    # ── Dados corporativos — preenchidos pelo admin no convite ───────
    departamento     = Column(String, nullable=True)
    cargo            = Column(String, nullable=True)

    criado_em        = Column(DateTime, default=datetime.utcnow)

    tenant = relationship("Tenant", back_populates="usuarios")

    @staticmethod
    def gerar_token():
        return secrets.token_urlsafe(32)