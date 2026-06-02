from datetime import datetime
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


class ChamadoAnexo(Base):
    __tablename__ = "chamado_anexos"

    id = Column(Integer, primary_key=True, index=True)
    chamado_id = Column(Integer, ForeignKey("chamados.id"), nullable=False, index=True)
    url = Column(String, nullable=False)
    filename = Column(String, nullable=False)
    nome_original = Column(String)
    mime_type = Column(String, nullable=False)
    tamanho_kb = Column(Integer, nullable=False, default=0)
    origem = Column(String, nullable=False, default="abertura")
    criado_em = Column(DateTime, default=datetime.utcnow)

    chamado = relationship("Chamado", back_populates="anexos")
