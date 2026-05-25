from sqlalchemy import (Column, Integer, String, Boolean,
                        DateTime, ForeignKey, Enum, Text)
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from app.database import Base

class StatusChamado(str, enum.Enum):
    aberto       = "aberto"
    em_andamento = "em_andamento"
    aguardando   = "aguardando"   # aguardando peça ou aprovação
    resolvido    = "resolvido"
    cancelado    = "cancelado"

class PrioridadeChamado(str, enum.Enum):
    baixa   = "baixa"    # SLA 72h
    media   = "media"    # SLA 24h
    alta    = "alta"     # SLA 8h
    critica = "critica"  # SLA 2h

class CategoriaChamado(str, enum.Enum):
    eletrica     = "eletrica"
    hidraulica   = "hidraulica"
    climatizacao = "climatizacao"
    mobiliario   = "mobiliario"
    estrutural   = "estrutural"
    seguranca    = "seguranca"
    outro        = "outro"

# Horas de SLA por prioridade
SLA_POR_PRIORIDADE = {
    "baixa":   72,
    "media":   24,
    "alta":    8,
    "critica": 2
}

class Chamado(Base):
    __tablename__ = "chamados"

    id                   = Column(Integer, primary_key=True, index=True)
    tenant_id            = Column(Integer, ForeignKey("tenants.id"))
    ambiente_id          = Column(Integer, ForeignKey("ambientes.id"),
                                  nullable=True)
    titulo               = Column(String, nullable=False)
    descricao            = Column(Text)
    categoria            = Column(Enum(CategoriaChamado),
                                  default=CategoriaChamado.outro)
    status               = Column(Enum(StatusChamado),
                                  default=StatusChamado.aberto)
    prioridade           = Column(Enum(PrioridadeChamado),
                                  default=PrioridadeChamado.media)

    # Fotos
    foto_abertura_url    = Column(String)
    foto_resolucao_url   = Column(String)

    # SLA
    sla_horas            = Column(Integer)
    sla_vence_em         = Column(DateTime)
    sla_vencido          = Column(Boolean, default=False)
    escalado             = Column(Boolean, default=False)

    # Pessoas
    nome_solicitante     = Column(String)
    email_solicitante    = Column(String)
    tecnico_id           = Column(Integer, ForeignKey("usuarios.id"),
                                  nullable=True)

    # Resolução
    descricao_resolucao  = Column(Text)
    checklist_ok         = Column(Boolean, default=False)

    # Timestamps
    aberto_em            = Column(DateTime, default=datetime.utcnow)
    assumido_em          = Column(DateTime, nullable=True)
    resolvido_em         = Column(DateTime, nullable=True)

    ambiente         = relationship("Ambiente", back_populates="chamados")
    tecnico          = relationship("Usuario")
    historico        = relationship(
                           "AuditoriaChamado",
                           back_populates="chamado",
                           order_by="AuditoriaChamado.criado_em"
                       )
    checklist_items  = relationship("ChecklistItem",
                                    back_populates="chamado")