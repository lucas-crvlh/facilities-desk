from pydantic import BaseModel
from datetime import datetime
from typing import Optional
from app.models.chamado import StatusChamado, PrioridadeChamado, CategoriaChamado


class ChecklistItemResponse(BaseModel):
    id: int
    descricao: str
    concluido: bool

    class Config:
        from_attributes = True


class ChamadoResponse(BaseModel):
    id: int
    titulo: str
    descricao: Optional[str]
    categoria: CategoriaChamado
    status: StatusChamado
    prioridade: PrioridadeChamado
    sla_horas: Optional[int]
    sla_vence_em: Optional[datetime]
    sla_vencido: bool
    nome_solicitante: Optional[str]
    aberto_em: datetime
    assumido_em: Optional[datetime]
    resolvido_em: Optional[datetime]
    tenant_id: int
    ambiente_id: Optional[int]
    checklist_items: list[ChecklistItemResponse] = []

    class Config:
        from_attributes = True


class TimelineItem(BaseModel):
    acao: str
    descricao: str
    quando: datetime


class TimelineResponse(BaseModel):
    chamado_id: int
    titulo: str
    status_atual: StatusChamado
    sla_vencido: bool
    timeline: list[TimelineItem]