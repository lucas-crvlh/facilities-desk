from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base


class ChecklistItem(Base):
    """
    Checklist obrigatório para fechamento do chamado.
    - Itens de template: criado_por = "template" (gerados na triagem)
    - Itens do técnico:  criado_por = "tecnico"  (adicionados manualmente)
    Técnico não consegue fechar sem concluir todos os itens.
    """
    __tablename__ = "checklist_items"

    id         = Column(Integer, primary_key=True, index=True)
    chamado_id = Column(Integer, ForeignKey("chamados.id"))
    descricao  = Column(String, nullable=False)
    concluido  = Column(Boolean, default=False)
    criado_por = Column(String, default="template")  # "template" | "tecnico"
    criado_em  = Column(DateTime, default=datetime.utcnow)
    concluido_em = Column(DateTime, nullable=True)

    chamado    = relationship("Chamado", back_populates="checklist_items")


CHECKLIST_TEMPLATES = {
    "eletrica": [
        "Disjuntor desligado antes da intervenção",
        "Teste de tensão realizado após reparo",
        "Equipamento normalizado e testado",
        "Área sinalizada durante o reparo"
    ],
    "hidraulica": [
        "Registro de água fechado durante reparo",
        "Vazamento estancado e testado",
        "Área seca e limpa após reparo",
        "Nenhum dano secundário identificado"
    ],
    "climatizacao": [
        "Filtro inspecionado",
        "Equipamento liga e desliga normalmente",
        "Temperatura atingida conforme setpoint",
        "Ruído anormal ausente"
    ],
    "mobiliario": [
        "Item reparado ou substituído",
        "Estabilidade testada",
        "Sem risco de acidente para o usuário"
    ],
    "seguranca": [
        "Área isolada durante a intervenção",
        "Risco eliminado ou mitigado",
        "Registro fotográfico antes e depois",
        "Responsável de segurança notificado"
    ],
    "outro": [
        "Problema identificado e resolvido",
        "Área inspecionada após reparo",
        "Nenhum risco residual identificado"
    ]
}