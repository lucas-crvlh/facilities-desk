from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr
from datetime import datetime, timedelta
from app.database import get_db
from app.models.convite import ConviteUsuario
from app.models.usuario import Usuario, RoleUsuario
from app.core.deps import get_current_user

router = APIRouter(prefix="/convites", tags=["Convites"])

ROLES_PODEM_CONVIDAR = {RoleUsuario.admin, RoleUsuario.gestor}


class ConviteCreate(BaseModel):
    email: str
    nome: str
    role: RoleUsuario
    departamento: str = ""
    cargo: str = ""


# ── Criar convite ────────────────────────────────────────────────────────────

@router.post("/")
def criar_convite(
    dados: ConviteCreate,
    background_tasks: BackgroundTasks,
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role not in ROLES_PODEM_CONVIDAR:
        raise HTTPException(status_code=403, detail="Sem permissão para convidar usuários")

    # Gestor não pode convidar admin ou diretor
    if current_user.role == RoleUsuario.gestor and dados.role in [RoleUsuario.admin, RoleUsuario.diretor]:
        raise HTTPException(status_code=403, detail="Gestores só podem convidar técnicos e outros gestores")

    # Verifica se já tem conta
    existente = db.query(Usuario).filter(Usuario.email == dados.email.lower()).first()
    if existente:
        raise HTTPException(status_code=400, detail="Já existe uma conta com este e-mail")

    # Verifica se já tem convite pendente válido
    convite_pendente = db.query(ConviteUsuario).filter(
        ConviteUsuario.email == dados.email.lower(),
        ConviteUsuario.usado == False,
        ConviteUsuario.expira_em > datetime.utcnow()
    ).first()
    if convite_pendente:
        raise HTTPException(
            status_code=400,
            detail="Já existe um convite ativo para este e-mail. Aguarde expirar ou reenvie."
        )

    convite = ConviteUsuario(
        tenant_id    = current_user.tenant_id,
        email        = dados.email.lower().strip(),
        nome         = dados.nome.strip(),
        role         = dados.role,
        departamento = dados.departamento,
        cargo        = dados.cargo,
        expira_em    = datetime.utcnow() + timedelta(days=7),
        criado_por   = current_user.id,
    )
    db.add(convite)
    db.commit()
    db.refresh(convite)

    # Envia e-mail de convite em background
    background_tasks.add_task(
        _enviar_convite,
        nome      = convite.nome,
        email     = convite.email,
        token     = convite.token,
        convidado_por = current_user.nome,
    )

    return {
        "mensagem":   f"Convite enviado para {convite.email}",
        "convite_id": convite.id,
        "expira_em":  convite.expira_em.isoformat(),
    }


# ── Listar convites ──────────────────────────────────────────────────────────

@router.get("/")
def listar_convites(
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role not in ROLES_PODEM_CONVIDAR:
        raise HTTPException(status_code=403, detail="Sem permissão")

    convites = db.query(ConviteUsuario).filter(
        ConviteUsuario.tenant_id == current_user.tenant_id
    ).order_by(ConviteUsuario.criado_em.desc()).all()

    return [
        {
            "id":          c.id,
            "email":       c.email,
            "nome":        c.nome,
            "role":        c.role,
            "usado":       c.usado,
            "expirado":    c.expira_em < datetime.utcnow() and not c.usado,
            "expira_em":   c.expira_em.isoformat(),
            "criado_em":   c.criado_em.isoformat(),
        }
        for c in convites
    ]


# ── Reenviar convite ─────────────────────────────────────────────────────────

@router.post("/{convite_id}/reenviar")
def reenviar_convite(
    convite_id: int,
    background_tasks: BackgroundTasks,
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role not in ROLES_PODEM_CONVIDAR:
        raise HTTPException(status_code=403, detail="Sem permissão")

    convite = db.query(ConviteUsuario).filter(
        ConviteUsuario.id == convite_id,
        ConviteUsuario.tenant_id == current_user.tenant_id,
        ConviteUsuario.usado == False
    ).first()

    if not convite:
        raise HTTPException(status_code=404, detail="Convite não encontrado ou já usado")

    # Renova o prazo e gera novo token
    from app.models.usuario import Usuario as UsuarioModel
    convite.token     = UsuarioModel.gerar_token()
    convite.expira_em = datetime.utcnow() + timedelta(days=7)
    db.commit()

    background_tasks.add_task(
        _enviar_convite,
        nome          = convite.nome,
        email         = convite.email,
        token         = convite.token,
        convidado_por = current_user.nome,
    )

    return {"mensagem": f"Convite reenviado para {convite.email}"}


# ── Helper de e-mail ─────────────────────────────────────────────────────────

def _enviar_convite(nome: str, email: str, token: str, convidado_por: str):
    try:
        from app.services.email_service import enviar_email
        from app.config import settings

        link = f"{settings.frontend_url}/ativar/{token}"
        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
            <div style="background-color: #1a1a2e; padding: 24px; border-radius: 12px 12px 0 0; text-align: center;">
                <h1 style="color: white; margin: 0; font-size: 22px;">Elus Facilities</h1>
            </div>
            <div style="background: #f9f9f9; padding: 32px; border-radius: 0 0 12px 12px;">
                <h2 style="color: #1a1a2e;">Olá, {nome}!</h2>
                <p style="color: #555;">
                    <strong>{convidado_por}</strong> convidou você para acessar o
                    sistema Elus Facilities. Clique no botão abaixo para criar sua senha e ativar sua conta.
                </p>
                <div style="text-align: center; margin: 32px 0;">
                    <a href="{link}"
                       style="background-color: #1a1a2e; color: white; padding: 14px 32px;
                              border-radius: 8px; text-decoration: none; font-weight: bold;">
                        Ativar Minha Conta
                    </a>
                </div>
                <p style="color: #888; font-size: 13px;">
                    Este link expira em <strong>7 dias</strong>.
                    Se você não esperava este e-mail, ignore-o.
                </p>
                <p style="color: #999; font-size: 12px; margin-top: 24px;">
                    Este é um e-mail automático. Por favor, não responda esta mensagem.
                </p>
            </div>
        </div>
        """
        enviar_email(email, "Você foi convidado — Elus Facilities", html)
    except Exception as e:
        print(f"Erro ao enviar convite para {email}: {e}")