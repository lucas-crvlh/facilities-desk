from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr
from datetime import datetime
from app.database import get_db
from app.models.usuario import Usuario, RoleUsuario
from app.core.security import hash_senha, verificar_senha, criar_access_token

router = APIRouter(prefix="/auth", tags=["Auth"])


class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    usuario: dict


class AtivarContaRequest(BaseModel):
    token: str
    senha: str


class SolicitarResetRequest(BaseModel):
    email: str


class ResetSenhaRequest(BaseModel):
    token: str
    nova_senha: str


# ── Ativação por convite ─────────────────────────────────────────────────────

@router.get("/convite/{token}")
def verificar_convite(token: str, db: Session = Depends(get_db)):
    """
    Chamado pelo frontend quando o usuário clica no link do e-mail.
    Retorna os dados do convite para pre-preencher a tela de ativação.
    """
    from app.models.convite import ConviteUsuario

    convite = db.query(ConviteUsuario).filter(
        ConviteUsuario.token == token,
        ConviteUsuario.usado == False,
        ConviteUsuario.expira_em > datetime.utcnow()
    ).first()

    if not convite:
        raise HTTPException(
            status_code=400,
            detail="Convite inválido ou expirado. Solicite um novo convite ao administrador."
        )

    return {
        "nome":         convite.nome,
        "email":        convite.email,
        "role":         convite.role,
        "departamento": convite.departamento,
        "cargo":        convite.cargo,
    }


@router.post("/ativar")
def ativar_conta(
    dados: AtivarContaRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    """
    Usuário define a senha e ativa a conta usando o token do convite.
    Único caminho para criar conta no sistema — registro aberto foi removido.
    """
    from app.models.convite import ConviteUsuario

    convite = db.query(ConviteUsuario).filter(
        ConviteUsuario.token == dados.token,
        ConviteUsuario.usado == False,
        ConviteUsuario.expira_em > datetime.utcnow()
    ).first()

    if not convite:
        raise HTTPException(
            status_code=400,
            detail="Convite inválido ou expirado. Solicite um novo convite ao administrador."
        )

    # Validação mínima de senha
    if len(dados.senha) < 8:
        raise HTTPException(status_code=400, detail="A senha deve ter no mínimo 8 caracteres")

    # Verifica se o e-mail já tem conta (convite enviado duas vezes, por exemplo)
    existente = db.query(Usuario).filter(Usuario.email == convite.email).first()
    if existente:
        raise HTTPException(status_code=400, detail="Já existe uma conta com este e-mail")

    # Cria o usuário com os dados do convite — não do body
    # Role, tenant e e-mail vêm do convite, não da requisição
    usuario = Usuario(
        tenant_id        = convite.tenant_id,
        nome             = convite.nome,
        email            = convite.email,
        senha_hash       = hash_senha(dados.senha),
        role             = convite.role,           # do convite, não do usuário
        departamento     = convite.departamento,
        cargo            = convite.cargo,
        ativo            = True,
        email_confirmado = True,                   # e-mail já validado pelo link
    )
    db.add(usuario)

    # Marca convite como usado
    convite.usado    = True
    convite.usado_em = datetime.utcnow()
    db.commit()
    db.refresh(usuario)

    # E-mail de boas-vindas em background
    background_tasks.add_task(
        _enviar_boas_vindas,
        nome  = usuario.nome,
        email = usuario.email,
        role  = usuario.role.value
    )

    return {
        "mensagem":  "Conta ativada com sucesso! Você já pode fazer login.",
        "email":     usuario.email,
        "nome":      usuario.nome,
    }


def _enviar_boas_vindas(nome: str, email: str, role: str):
    try:
        from app.services.email_service import enviar_email
        from app.config import settings

        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
            <div style="background-color: #1a1a2e; padding: 24px; border-radius: 12px 12px 0 0; text-align: center;">
                <h1 style="color: white; margin: 0; font-size: 22px;">Elus Facilities</h1>
            </div>
            <div style="background: #f9f9f9; padding: 32px; border-radius: 0 0 12px 12px;">
                <h2 style="color: #1a1a2e;">Bem-vindo, {nome}!</h2>
                <p style="color: #555;">Sua conta foi ativada com sucesso.</p>
                <div style="background: white; border-radius: 8px; padding: 16px; margin: 16px 0; border-left: 4px solid #1a1a2e;">
                    <p style="margin: 0; color: #333;"><strong>Acesso:</strong> {settings.frontend_url}</p>
                    <p style="margin: 8px 0 0; color: #333;"><strong>Perfil:</strong> {role}</p>
                </div>
                <p style="color: #999; font-size: 12px; margin-top: 24px;">
                    Este é um e-mail automático. Por favor, não responda esta mensagem.
                </p>
            </div>
        </div>
        """
        enviar_email(email, "Conta ativada — Elus Facilities", html)
    except Exception as e:
        print(f"Erro ao enviar e-mail de boas-vindas: {e}")


# ── Login ────────────────────────────────────────────────────────────────────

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
            detail="Conta não ativada. Verifique seu e-mail de convite."
        )

    token = criar_access_token(data={"sub": str(usuario.id)})

    return {
        "access_token": token,
        "token_type":   "bearer",
        "usuario": {
            "id":        usuario.id,
            "nome":      usuario.nome,
            "email":     usuario.email,
            "role":      usuario.role,
            "tenant_id": usuario.tenant_id
        }
    }


# ── Reset de senha ───────────────────────────────────────────────────────────

@router.post("/solicitar-reset")
def solicitar_reset(
    dados: SolicitarResetRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    usuario = db.query(Usuario).filter(Usuario.email == dados.email).first()
    # Resposta genérica — não revela se o e-mail existe ou não
    if not usuario:
        return {"mensagem": "Se o e-mail existir, você receberá as instruções."}

    token = Usuario.gerar_token()
    usuario.token_confirmacao = token
    db.commit()

    background_tasks.add_task(_enviar_reset, dados.email, token)
    return {"mensagem": "Se o e-mail existir, você receberá as instruções."}


def _enviar_reset(email: str, token: str):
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
                <p style="color: #555;">Clique no botão abaixo para redefinir sua senha. O link expira em 1 hora.</p>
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
        enviar_email(email, "Redefinição de senha — Elus Facilities", html)
    except Exception as e:
        print(f"Erro ao enviar e-mail de reset: {e}")


@router.post("/redefinir-senha")
def redefinir_senha(dados: ResetSenhaRequest, db: Session = Depends(get_db)):
    usuario = db.query(Usuario).filter(
        Usuario.token_confirmacao == dados.token
    ).first()

    if not usuario:
        raise HTTPException(status_code=400, detail="Token inválido ou expirado")

    if len(dados.nova_senha) < 8:
        raise HTTPException(status_code=400, detail="A senha deve ter no mínimo 8 caracteres")

    usuario.senha_hash        = hash_senha(dados.nova_senha)
    usuario.token_confirmacao = None
    db.commit()

    return {"mensagem": "Senha redefinida com sucesso!"}