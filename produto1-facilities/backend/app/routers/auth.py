from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from pydantic import BaseModel
from app.database import get_db
from app.models.usuario import Usuario, RoleUsuario
from app.core.security import hash_senha, verificar_senha, criar_access_token
from app.services.email_service import enviar_email_confirmacao

router = APIRouter(prefix="/auth", tags=["Auth"])


class UsuarioCreate(BaseModel):
    nome: str
    email: str
    senha: str
    role: RoleUsuario = RoleUsuario.tecnico
    tenant_id: int = 1


class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    usuario: dict


@router.post("/registro")
def registrar_usuario(dados: UsuarioCreate, db: Session = Depends(get_db)):
    existente = db.query(Usuario).filter(Usuario.email == dados.email).first()
    if existente:
        raise HTTPException(status_code=400, detail="Email já cadastrado")

    token = Usuario.gerar_token()

    usuario = Usuario(
        tenant_id=dados.tenant_id,
        nome=dados.nome,
        email=dados.email,
        senha_hash=hash_senha(dados.senha),
        role=dados.role,
        email_confirmado=False,
        token_confirmacao=token
    )
    db.add(usuario)
    db.commit()
    db.refresh(usuario)

    try:
        enviar_email_confirmacao(dados.nome, dados.email, token)
    except Exception as e:
        print(f"Erro ao enviar e-mail: {e}")

    return {
        "mensagem": "Cadastro realizado! Verifique seu e-mail para confirmar a conta.",
        "id": usuario.id,
        "email": usuario.email
    }


@router.get("/confirmar-email/{token}")
def confirmar_email(token: str, db: Session = Depends(get_db)):
    usuario = db.query(Usuario).filter(
        Usuario.token_confirmacao == token
    ).first()

    if not usuario:
        raise HTTPException(status_code=400, detail="Token inválido ou expirado")

    usuario.email_confirmado = True
    usuario.token_confirmacao = None
    usuario.ativo = True
    db.commit()

    return {"mensagem": "E-mail confirmado com sucesso! Você já pode fazer login."}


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

    if not usuario.email_confirmado:
        raise HTTPException(
            status_code=403,
            detail="E-mail não confirmado. Verifique sua caixa de entrada."
        )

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
def me():
    return {"mensagem": "Use o token para acessar este endpoint"}

class SolicitarResetRequest(BaseModel):
    email: str


class ResetSenhaRequest(BaseModel):
    token: str
    nova_senha: str


@router.post("/solicitar-reset")
def solicitar_reset(dados: SolicitarResetRequest, db: Session = Depends(get_db)):
    usuario = db.query(Usuario).filter(Usuario.email == dados.email).first()
    if not usuario:
        return {"mensagem": "Se o e-mail existir, você receberá as instruções."}

    token = Usuario.gerar_token()
    usuario.token_confirmacao = token
    db.commit()

    try:
        from app.services.email_service import enviar_email
        from app.config import settings
        link = f"{settings.frontend_url}/redefinir-senha/{token}"
        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
            <div style="background-color: #1a1a2e; padding: 24px; border-radius: 12px 12px 0 0; text-align: center;">
                <h1 style="color: white; margin: 0; font-size: 22px;">Elus Facilities</h1>
            </div>
            <div style="background: #f9f9f9; padding: 32px; border-radius: 0 0 12px 12px;">
                <h2 style="color: #1a1a2e;">Redefinição de senha</h2>
                <p style="color: #555;">Clique no botão abaixo para redefinir sua senha.</p>
                <div style="text-align: center; margin: 32px 0;">
                    <a href="{link}"
                       style="background-color: #1a1a2e; color: white; padding: 14px 32px;
                              border-radius: 8px; text-decoration: none; font-weight: bold;">
                        Redefinir Senha
                    </a>
                </div>
                <p style="color: #999; font-size: 12px;">Se você não solicitou isso, ignore este e-mail.</p>
            </div>
        </div>
        """
        enviar_email(dados.email, "Redefinição de senha — Elus Facilities", html)
    except Exception as e:
        print(f"Erro ao enviar e-mail: {e}")

    return {"mensagem": "Se o e-mail existir, você receberá as instruções."}


@router.post("/redefinir-senha")
def redefinir_senha(dados: ResetSenhaRequest, db: Session = Depends(get_db)):
    usuario = db.query(Usuario).filter(
        Usuario.token_confirmacao == dados.token
    ).first()

    if not usuario:
        raise HTTPException(status_code=400, detail="Token inválido ou expirado")

    usuario.senha_hash = hash_senha(dados.nova_senha)
    usuario.token_confirmacao = None
    db.commit()

    return {"mensagem": "Senha redefinida com sucesso!"}