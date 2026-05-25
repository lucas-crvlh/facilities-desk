from pydantic import BaseModel
from app.models.usuario import RoleUsuario


class UsuarioResponse(BaseModel):
    id: int
    nome: str
    email: str
    role: RoleUsuario
    tenant_id: int
    ativo: bool

    class Config:
        from_attributes = True