from pydantic import BaseModel
from typing import Optional


class AmbienteCreate(BaseModel):
    nome:       str
    tipo:       str
    # Legado — mantido por compatibilidade
    localizacao: Optional[str] = None
    # Hierarquia estruturada
    predio:     Optional[str] = None
    andar:      Optional[str] = None
    setor:      Optional[str] = None
    area:       Optional[str] = None


class AmbienteResponse(BaseModel):
    id:             int
    nome:           str
    tipo:           str
    localizacao:    Optional[str] = None
    predio:         Optional[str] = None
    andar:          Optional[str] = None
    setor:          Optional[str] = None
    area:           Optional[str] = None
    qr_code_id:     str
    qr_code_imagem: Optional[str] = None
    tenant_id:      int
    ativo:          bool

    class Config:
        from_attributes = True