from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime
from app.database import get_db
from app.models.chamado import Chamado, StatusChamado, SLA_POR_PRIORIDADE
from app.models.ambiente import Ambiente
from app.models.checklist import ChecklistItem, CHECKLIST_TEMPLATES
from app.services.auditoria_service import registrar
from app.services.sla_service import calcular_vencimento
from app.services.notificacao import enviar_alerta
import shutil, os

router = APIRouter(prefix="/chamados", tags=["Chamados"])


@router.post("/")
async def abrir_chamado(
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
    """
    Abre um novo chamado a partir do QR Code escaneado.
    Cria checklist automático por categoria.
    Inicia a contagem do SLA.
    """
    ambiente = db.query(Ambiente).filter(
        Ambiente.qr_code_id == qr_id
    ).first()

    # Salva foto de abertura se enviada
    foto_url = None
    if foto:
        os.makedirs("uploads/abertura", exist_ok=True)
        foto_url = f"uploads/abertura/{foto.filename}"
        with open(foto_url, "wb") as f:
            shutil.copyfileobj(foto.file, f)

    chamado = Chamado(
        tenant_id=ambiente.tenant_id if ambiente else 1,
        ambiente_id=ambiente.id if ambiente else None,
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

    # Cria checklist automático pela categoria
    template = CHECKLIST_TEMPLATES.get(
        categoria, CHECKLIST_TEMPLATES["outro"]
    )
    for item_desc in template:
        db.add(ChecklistItem(chamado_id=chamado.id, descricao=item_desc))
    db.commit()

    # Registra na auditoria
    nome_local = ambiente.nome if ambiente else "não identificado"
    registrar(
        db=db,
        chamado_id=chamado.id,
        acao="aberto",
        descricao=f"Chamado aberto por {nome_solicitante} "
                  f"via QR Code do ambiente '{nome_local}'"
    )

    enviar_alerta(chamado, nome_local)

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
    tecnico_id: int,
    db: Session = Depends(get_db)
):
    """
    Técnico assume o chamado.
    Muda status para em_andamento e registra na auditoria.
    """
    chamado = db.query(Chamado).filter(Chamado.id == chamado_id).first()
    if not chamado:
        raise HTTPException(status_code=404, detail="Chamado não encontrado")

    chamado.status = StatusChamado.em_andamento
    chamado.tecnico_id = tecnico_id
    chamado.assumido_em = datetime.utcnow()
    db.commit()

    registrar(
        db, chamado_id, "assumido",
        f"Chamado assumido pelo técnico ID {tecnico_id}"
    )
    return {"mensagem": "Chamado assumido com sucesso"}


@router.patch("/{chamado_id}/checklist/{item_id}")
def concluir_item_checklist(
    chamado_id: int,
    item_id: int,
    db: Session = Depends(get_db)
):
    """
    Marca um item do checklist como concluído.
    """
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
    db: Session                = Depends(get_db)
):
    """
    Fecha o chamado com evidência de resolução.
    Exige checklist 100% completo e foto final.
    """
    chamado = db.query(Chamado).filter(Chamado.id == chamado_id).first()
    if not chamado:
        raise HTTPException(status_code=404, detail="Chamado não encontrado")

    # Bloqueia se checklist incompleto
    itens_pendentes = [
        i for i in chamado.checklist_items if not i.concluido
    ]
    if itens_pendentes:
        raise HTTPException(
            status_code=400,
            detail=f"Checklist incompleto: "
                   f"{len(itens_pendentes)} item(ns) pendente(s)"
        )

    # Salva foto de resolução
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

    registrar(
        db, chamado_id, "resolvido",
        f"Resolvido: {descricao_resolucao}"
    )
    return {"mensagem": "Chamado resolvido com evidência registrada"}


@router.get("/{chamado_id}/timeline")
def ver_timeline(chamado_id: int, db: Session = Depends(get_db)):
    """
    Retorna o histórico completo de um chamado.
    Usado para auditoria e acompanhamento.
    """
    chamado = db.query(Chamado).filter(Chamado.id == chamado_id).first()
    if not chamado:
        raise HTTPException(status_code=404, detail="Chamado não encontrado")

    return {
        "chamado_id": chamado_id,
        "titulo": chamado.titulo,
        "status_atual": chamado.status,
        "sla_vencido": chamado.sla_vencido,
        "timeline": [
            {
                "acao": e.acao,
                "descricao": e.descricao,
                "quando": e.criado_em
            }
            for e in chamado.historico
        ]
    }


@router.get("/")
def listar_chamados(
    status: str = None,
    prioridade: str = None,
    tenant_id: int = 1,
    db: Session = Depends(get_db)
):
    """
    Lista chamados com filtros opcionais.
    """
    query = db.query(Chamado).filter(Chamado.tenant_id == tenant_id)

    if status:
        query = query.filter(Chamado.status == status)
    if prioridade:
        query = query.filter(Chamado.prioridade == prioridade)

    return query.order_by(Chamado.aberto_em.desc()).all()