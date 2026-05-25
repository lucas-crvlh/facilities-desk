from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class AuditoriaChamado(Base):
    """
    Timeline completa de cada chamado.
    Registra toda ação: abertura, mudança de status,
    escalonamento, resolução.
    Essencial para auditorias ISO e proteção jurídica.
    """
    __tablename__ = "auditoria_chamados"

    id         = Column(Integer, primary_key=True, index=True)
    chamado_id = Column(Integer, ForeignKey("chamados.id"))
    usuario_id = Column(Integer, ForeignKey("usuarios.id"), nullable=True)
    acao       = Column(String)   # aberto | assumido | escalado | resolvido
    descricao  = Column(Text)
    criado_em  = Column(DateTime, default=datetime.utcnow)

    chamado    = relationship("Chamado", back_populates="historico")
    usuario    = relationship("Usuario")