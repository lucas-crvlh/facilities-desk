from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Enum
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from app.database import Base

class RoleUsuario(str, enum.Enum):
    tecnico  = "tecnico"   # abre e fecha chamados
    gestor   = "gestor"    # vê todos do setor + aprova fechamentos
    admin    = "admin"     # acesso total
    diretor  = "diretor"   # visão consolidada, somente leitura

class Usuario(Base):
    __tablename__ = "usuarios"

    id          = Column(Integer, primary_key=True, index=True)
    tenant_id   = Column(Integer, ForeignKey("tenants.id"))
    nome        = Column(String, nullable=False)
    email       = Column(String, unique=True, nullable=False)
    senha_hash  = Column(String, nullable=False)
    role        = Column(Enum(RoleUsuario), default=RoleUsuario.tecnico)
    ativo       = Column(Boolean, default=True)
    criado_em   = Column(DateTime, default=datetime.utcnow)

    tenant      = relationship("Tenant", back_populates="usuarios")