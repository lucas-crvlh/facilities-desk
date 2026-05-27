from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime
from app.database import get_db
from app.models.chamado import Chamado, StatusChamado, SLA_POR_PRIORIDADE
from app.models.ambiente import Ambiente
from app.models.checklist import ChecklistItem, CHECKLIST_TEMPLATES
from app.schemas.chamado import ChamadoResponse, TimelineResponse, TimelineItem
from app.services.auditoria_service import registrar
from app.services.sla_service import calcular_vencimento
from app.services.notificacao import enviar_alerta
from app.core.deps import get_current_user
from app.models.usuario import Usuario, RoleUsuario
from slowapi import Limiter
from slowapi.util import get_remote_address
from fastapi import Request

limiter = Limiter(key_func=get_remote_address)
import shutil, os

router = APIRouter(prefix="/chamados", tags=["Chamados"])

TRANSICOES_VALIDAS = {
    StatusChamado.aberto:       [StatusChamado.em_andamento, StatusChamado.cancelado],
    StatusChamado.em_andamento: [StatusChamado.aguardando, StatusChamado.resolvido, StatusChamado.cancelado],
    StatusChamado.aguardando:   [StatusChamado.em_andamento, StatusChamado.cancelado],
    StatusChamado.resolvido:    [StatusChamado.aberto],
    StatusChamado.cancelado:    []
}


def validar_transicao(status_atual: StatusChamado, novo_status: StatusChamado):
    permitidos = TRANSICOES_VALIDAS.get(status_atual, [])
    if novo_status not in permitidos:
        raise HTTPException(
            status_code=400,
            detail=f"Transição inválida: '{status_atual}' → '{novo_status}'. "
                   f"Permitidos: {[s.value for s in permitidos]}"
        )


@router.post("/")
@limiter.limit("5/minute")
async def abrir_chamado(
    request: Request,
    qr_id: str             = Form(...),
    titulo: str            = Form(...),
    descricao: str         = Form(""),
    categoria: str         = Form("outro"),
    prioridade: str        = Form("media"),
    nome_solicitante: str  = Form(...),
    email_solicitante: str = Form(""),
    foto: UploadFile       = File(None),
    db: Session            = Depends(get_db)
):
    ambiente = db.query(Ambiente).filter(
        Ambiente.qr_code_id == qr_id,
        Ambiente.ativo == True
    ).first()

    if not ambiente:
        raise HTTPException(status_code=404, detail="QR Code inválido")

    foto_url = None
    if foto:
        os.makedirs("uploads/abertura", exist_ok=True)
        foto_url = f"uploads/abertura/{foto.filename}"
        with open(foto_url, "wb") as f:
            shutil.copyfileobj(foto.file, f)

    chamado = Chamado(
        tenant_id=ambiente.tenant_id,
        ambiente_id=ambiente.id,
        titulo=titulo,
        descricao=descricao,
        categoria=categoria,
        prioridade=prioridade,
        foto_abertura_url=foto_url,
        sla_horas=SLA_POR_PRIORIDADE.get(prioridade, 24),
        sla_vence_em=calcular_vencimento(prioridade),
        nome_solicitante=nome_solicitante,
        email_solicitante=email_solicitante
    )
    db.add(chamado)
    db.commit()
    db.refresh(chamado)

    template = CHECKLIST_TEMPLATES.get(categoria, CHECKLIST_TEMPLATES["outro"])
    for item_desc in template:
        db.add(ChecklistItem(chamado_id=chamado.id, descricao=item_desc))
    db.commit()

    registrar(
        db=db,
        chamado_id=chamado.id,
        acao="aberto",
        descricao=f"Chamado aberto por {nome_solicitante} via QR Code do ambiente '{ambiente.nome}'"
    )
    enviar_alerta(chamado, ambiente.nome)

    if chamado.email_solicitante:
        try:
            from app.services.email_service import enviar_email_chamado_aberto
            enviar_email_chamado_aberto(
                email=chamado.email_solicitante,
                nome=chamado.nome_solicitante,
                numero=chamado.id,
                titulo=chamado.titulo,
                sla_horas=chamado.sla_horas
            )
        except Exception as e:
            print(f"Erro ao enviar e-mail: {e}")

    return {
        "numero_chamado": chamado.id,
        "titulo": chamado.titulo,
        "prioridade": chamado.prioridade,
        "sla_horas": chamado.sla_horas,
        "vence_em": chamado.sla_vence_em,
        "checklist_itens": len(template),
        "mensagem": "Chamado aberto com sucesso"
    }


@router.patch("/{chamado_id}/assumir")
def assumir_chamado(
    chamado_id: int,
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    chamado = db.query(Chamado).filter(
        Chamado.id == chamado_id,
        Chamado.tenant_id == current_user.tenant_id
    ).first()
    if not chamado:
        raise HTTPException(status_code=404, detail="Chamado não encontrado")

    validar_transicao(chamado.status, StatusChamado.em_andamento)

    chamado.status = StatusChamado.em_andamento
    chamado.tecnico_id = current_user.id
    chamado.assumido_em = datetime.utcnow()
    db.commit()

    registrar(db, chamado_id, "assumido", f"Assumido por {current_user.nome}")
    return {"mensagem": "Chamado assumido com sucesso"}


@router.patch("/{chamado_id}/checklist/{item_id}")
def concluir_item_checklist(
    chamado_id: int,
    item_id: int,
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    item = db.query(ChecklistItem).filter(
        ChecklistItem.id == item_id,
        ChecklistItem.chamado_id == chamado_id
    ).first()

    if not item:
        raise HTTPException(status_code=404, detail="Item não encontrado")

    item.concluido = True
    db.commit()
    return {"mensagem": f"Item '{item.descricao}' concluído"}


@router.patch("/{chamado_id}/resolver")
async def resolver_chamado(
    chamado_id: int,
    descricao_resolucao: str   = Form(...),
    foto_resolucao: UploadFile = File(None),
    current_user: Usuario      = Depends(get_current_user),
    db: Session                = Depends(get_db)
):
    chamado = db.query(Chamado).filter(
        Chamado.id == chamado_id,
        Chamado.tenant_id == current_user.tenant_id
    ).first()
    if not chamado:
        raise HTTPException(status_code=404, detail="Chamado não encontrado")

    validar_transicao(chamado.status, StatusChamado.resolvido)

    itens_pendentes = [i for i in chamado.checklist_items if not i.concluido]
    if itens_pendentes:
        raise HTTPException(
            status_code=400,
            detail=f"Checklist incompleto: {len(itens_pendentes)} item(ns) pendente(s)"
        )

    foto_url = None
    if foto_resolucao:
        os.makedirs("uploads/resolucao", exist_ok=True)
        foto_url = f"uploads/resolucao/{foto_resolucao.filename}"
        with open(foto_url, "wb") as f:
            shutil.copyfileobj(foto_resolucao.file, f)

    chamado.status = StatusChamado.resolvido
    chamado.descricao_resolucao = descricao_resolucao
    chamado.foto_resolucao_url = foto_url
    chamado.checklist_ok = True
    chamado.resolvido_em = datetime.utcnow()
    db.commit()

    registrar(db, chamado_id, "resolvido", f"Resolvido por {current_user.nome}: {descricao_resolucao}")
    return {"mensagem": "Chamado resolvido com evidência registrada"}

@router.get("/{chamado_id}", response_model=ChamadoResponse)
def buscar_chamado(
    chamado_id: int,
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    chamado = db.query(Chamado).filter(
        Chamado.id == chamado_id,
        Chamado.tenant_id == current_user.tenant_id
    ).first()
    if not chamado:
        raise HTTPException(status_code=404, detail="Chamado não encontrado")
    return chamado

@router.get("/{chamado_id}/timeline", response_model=TimelineResponse)
def ver_timeline(
    chamado_id: int,
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    chamado = db.query(Chamado).filter(
        Chamado.id == chamado_id,
        Chamado.tenant_id == current_user.tenant_id
    ).first()
    if not chamado:
        raise HTTPException(status_code=404, detail="Chamado não encontrado")

    return TimelineResponse(
        chamado_id=chamado_id,
        titulo=chamado.titulo,
        status_atual=chamado.status,
        sla_vencido=chamado.sla_vencido,
        timeline=[
            TimelineItem(
                acao=e.acao,
                descricao=e.descricao,
                quando=e.criado_em
            )
            for e in chamado.historico
        ]
    )


@router.get("/", response_model=dict)
def listar_chamados(
    status: str = None,
    prioridade: str = None,
    page: int = 1,
    size: int = 20,
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Chamado).filter(
        Chamado.tenant_id == current_user.tenant_id
    )
    if status:
        query = query.filter(Chamado.status == status)
    if prioridade:
        query = query.filter(Chamado.prioridade == prioridade)

    total = query.count()
    items = query.order_by(Chamado.aberto_em.desc()) \
                 .offset((page - 1) * size) \
                 .limit(size) \
                 .all()

    return {
    "items": [ChamadoResponse.model_validate(c) for c in items],
    "total": total,
    "page": page,
    "pages": max(1, -(-total // size))
}