from pydantic import BaseModel
from typing import Optional


class AmbienteResponse(BaseModel):
    id: int
    nome: str
    localizacao: str
    tipo: str
    qr_code_id: str
    qr_code_imagem: Optional[str] = None
    tenant_id: int
    ativo: bool

    class Config:
        from_attributes = True


class AmbienteCreate(BaseModel):
    nome: str
    localizacao: str
    tipo: str