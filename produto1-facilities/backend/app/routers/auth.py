from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr
from app.database import get_db
from app.models.usuario import Usuario, RoleUsuario
from app.core.security import hash_senha, verificar_senha, criar_access_token

router = APIRouter(prefix="/auth", tags=["Auth"])


class UsuarioCreate(BaseModel):
    nome: str
    email: str
    senha: str
    role: RoleUsuario = RoleUsuario.tecnico
    tenant_id: int


class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    usuario: dict


@router.post("/registro")
def registrar_usuario(dados: UsuarioCreate, db: Session = Depends(get_db)):
    existente = db.query(Usuario).filter(Usuario.email == dados.email).first()
    if existente:
        raise HTTPException(status_code=400, detail="Email já cadastrado")

    usuario = Usuario(
        tenant_id=dados.tenant_id,
        nome=dados.nome,
        email=dados.email,
        senha_hash=hash_senha(dados.senha),
        role=dados.role
    )
    db.add(usuario)
    db.commit()
    db.refresh(usuario)

    return {
        "id": usuario.id,
        "nome": usuario.nome,
        "email": usuario.email,
        "role": usuario.role,
        "tenant_id": usuario.tenant_id
    }


@router.post("/login", response_model=TokenResponse)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):
    usuario = db.query(Usuario).filter(
        Usuario.email == form_data.username
    ).first()

    if not usuario or not verificar_senha(form_data.password, usuario.senha_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email ou senha incorretos"
        )

    if not usuario.ativo:
        raise HTTPException(status_code=403, detail="Usuário inativo")

    token = criar_access_token(data={"sub": str(usuario.id)})

    return {
        "access_token": token,
        "token_type": "bearer",
        "usuario": {
            "id": usuario.id,
            "nome": usuario.nome,
            "email": usuario.email,
            "role": usuario.role,
            "tenant_id": usuario.tenant_id
        }
    }


@router.get("/me")
def me(db: Session = Depends(get_db)):
    return {"mensagem": "Use o token para acessar este endpoint"}