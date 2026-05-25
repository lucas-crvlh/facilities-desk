from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid
from app.database import Base

class Ambiente(Base):
    """
    Representa um local ou equipamento que pode ter um QR Code.
    Exemplos: Sala de Calibração 1, Ar-condicionado Lab 3, Banheiro Masculino
    """
    __tablename__ = "ambientes"

    id          = Column(Integer, primary_key=True, index=True)
    tenant_id   = Column(Integer, ForeignKey("tenants.id"))
    nome        = Column(String, nullable=False)
    localizacao = Column(String)
    tipo        = Column(String)  # sala | equipamento | externo
    qr_code_id  = Column(String, unique=True,
                         default=lambda: str(uuid.uuid4()))
    ativo       = Column(Boolean, default=True)
    criado_em   = Column(DateTime, default=datetime.utcnow)

    tenant      = relationship("Tenant", back_populates="ambientes")
    chamados    = relationship("Chamado", back_populates="ambiente")