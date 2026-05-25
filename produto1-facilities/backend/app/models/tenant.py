from sqlalchemy import Column, Integer, String, Boolean, DateTime
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class Tenant(Base):
    """
    Representa uma empresa ou unidade.
    Multi-tenant: cada empresa tem seus dados isolados.
    Exemplo: Elus SP, Elus RJ, Cliente X
    """
    __tablename__ = "tenants"

    id        = Column(Integer, primary_key=True, index=True)
    nome      = Column(String, nullable=False)   # "Elus Instrumentação"
    slug      = Column(String, unique=True)      # "elus" — usado na URL
    ativo     = Column(Boolean, default=True)
    criado_em = Column(DateTime, default=datetime.utcnow)

    usuarios  = relationship("Usuario", back_populates="tenant")
    ambientes = relationship("Ambiente", back_populates="tenant")