from pydantic import BaseModel
from datetime import datetime
from typing import Optional
from app.models.chamado import StatusChamado, PrioridadeChamado, CategoriaChamado


class ChecklistItemResponse(BaseModel):
    id: int
    descricao: str
    concluido: bool
    criado_por: Optional[str] = "template"

    class Config:
        from_attributes = True


class ChamadoAnexoResponse(BaseModel):
    id: int
    url: str
    filename: str
    nome_original: Optional[str] = None
    mime_type: str
    tamanho_kb: int
    origem: str
    criado_em: datetime

    class Config:
        from_attributes = True


class ChamadoResponse(BaseModel):
    id: int
    titulo: str
    descricao: Optional[str] = None
    foto_abertura_url: Optional[str] = None

    # Nullable até triagem
    categoria:  Optional[CategoriaChamado] = None
    prioridade: Optional[PrioridadeChamado] = None

    status:       StatusChamado
    sla_horas:    Optional[int] = None
    sla_vence_em: Optional[datetime] = None
    sla_vencido:  Optional[bool] = False

    # Escalonamento
    escalado:             Optional[bool] = False
    gestor_notificado:    Optional[bool] = False
    atraso_justificativa: Optional[str] = None
    novo_prazo:           Optional[datetime] = None

    nome_solicitante:  Optional[str] = None
    email_solicitante: Optional[str] = None

    aberto_em:    datetime
    assumido_em:  Optional[datetime] = None
    resolvido_em: Optional[datetime] = None

    tenant_id:   int
    ambiente_id: Optional[int] = None
    tecnico_id:  Optional[int] = None

    checklist_items: list[ChecklistItemResponse] = []
    anexos: list[ChamadoAnexoResponse] = []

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
