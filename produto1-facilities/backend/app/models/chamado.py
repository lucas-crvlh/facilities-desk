from sqlalchemy import (Column, Integer, String, Boolean,
                        DateTime, ForeignKey, Enum, Text)
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from app.database import Base


class StatusChamado(str, enum.Enum):
    aberto       = "aberto"
    triagem      = "triagem"
    em_andamento = "em_andamento"
    aguardando   = "aguardando"
    atrasado     = "atrasado"      # SLA vencido — técnico deve justificar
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


SLA_POR_PRIORIDADE = {
    "baixa":   72,
    "media":   24,
    "alta":    8,
    "critica": 2
}


class Chamado(Base):
    __tablename__ = "chamados"

    id          = Column(Integer, primary_key=True, index=True)
    tenant_id   = Column(Integer, ForeignKey("tenants.id"))
    ambiente_id = Column(Integer, ForeignKey("ambientes.id"), nullable=True)
    titulo      = Column(String, nullable=False)
    descricao   = Column(Text)

    # ── Classificação técnica ────────────────────────────────────────
    categoria  = Column(Enum(CategoriaChamado), nullable=True)
    prioridade = Column(Enum(PrioridadeChamado), nullable=True)
    status     = Column(Enum(StatusChamado), default=StatusChamado.aberto)

    # ── Fotos ────────────────────────────────────────────────────────
    foto_abertura_url  = Column(String)
    foto_resolucao_url = Column(String)

    # ── SLA ──────────────────────────────────────────────────────────
    sla_horas    = Column(Integer, nullable=True)
    sla_vence_em = Column(DateTime, nullable=True)
    sla_vencido  = Column(Boolean, default=False)
    escalado     = Column(Boolean, default=False)
    escalado_em  = Column(DateTime, nullable=True)   # quando o SLA venceu

    # ── Escalonamento ────────────────────────────────────────────────
    gestor_notificado        = Column(Boolean, default=False)
    gestor_notificado_em     = Column(DateTime, nullable=True)
    atraso_justificativa     = Column(Text, nullable=True)
    novo_prazo               = Column(DateTime, nullable=True)

    # ── Triagem ──────────────────────────────────────────────────────
    classificado_em  = Column(DateTime, nullable=True)
    classificado_por = Column(Integer, ForeignKey("usuarios.id"), nullable=True)

    # ── Pessoas ──────────────────────────────────────────────────────
    nome_solicitante  = Column(String)
    email_solicitante = Column(String)
    tecnico_id        = Column(Integer, ForeignKey("usuarios.id"), nullable=True)

    # ── Resolução ────────────────────────────────────────────────────
    descricao_resolucao = Column(Text)
    checklist_ok        = Column(Boolean, default=False)

    # ── Timestamps ───────────────────────────────────────────────────
    aberto_em    = Column(DateTime, default=datetime.utcnow)
    assumido_em  = Column(DateTime, nullable=True)
    resolvido_em = Column(DateTime, nullable=True)

    # ── Relacionamentos ──────────────────────────────────────────────
    ambiente      = relationship("Ambiente", back_populates="chamados")
    tecnico       = relationship("Usuario", foreign_keys=[tecnico_id])
    classificador = relationship("Usuario", foreign_keys=[classificado_por])
    historico     = relationship(
        "AuditoriaChamado",
        back_populates="chamado",
        order_by="AuditoriaChamado.criado_em"
    )
    checklist_items = relationship("ChecklistItem", back_populates="chamado")
    anexos = relationship("ChamadoAnexo", back_populates="chamado")
