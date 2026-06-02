from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session, selectinload
from datetime import datetime, timedelta
import httpx
import json
from app.database import get_db
from app.config import settings
from app.models.chamado import (Chamado, StatusChamado, PrioridadeChamado,
                                 CategoriaChamado, SLA_POR_PRIORIDADE)
from app.models.anexo import ChamadoAnexo
from app.models.ambiente import Ambiente
from app.models.checklist import ChecklistItem, CHECKLIST_TEMPLATES
from app.schemas.chamado import ChamadoResponse, TimelineResponse, TimelineItem
from app.services.auditoria_service import registrar
from app.services.notificacao import enviar_alerta
from app.services.storage_service import fazer_upload
from app.core.deps import get_current_user
from app.models.usuario import Usuario, RoleUsuario
from slowapi import Limiter
from slowapi.util import get_remote_address
from fastapi import Request

limiter = Limiter(key_func=get_remote_address)

router = APIRouter(prefix="/chamados", tags=["Chamados"])

MAX_AUDIO_SIZE = 10 * 1024 * 1024
GROQ_TRANSCRIPTION_URL = "https://api.groq.com/openai/v1/audio/transcriptions"
AUDIO_TRANSCRIPTION_ERROR = (
    "Transcrição indisponível no momento. "
    "Você pode digitar a descrição manualmente."
)
AUDIO_MIME_EXTENSIONS = {
    "audio/webm": ".webm",
    "audio/mp4": ".mp4",
    "audio/mpeg": ".mp3",
    "audio/mp3": ".mp3",
    "audio/mpga": ".mpga",
    "audio/m4a": ".m4a",
    "audio/ogg": ".ogg",
    "audio/wav": ".wav",
}

MAX_ANEXOS_ABERTURA = 5
TIPOS_ANEXO_ABERTURA = {
    "image/jpeg",
    "image/png",
    "image/webp",
    "application/pdf",
}

TRANSICOES_VALIDAS = {
    StatusChamado.aberto:       [StatusChamado.triagem, StatusChamado.cancelado],
    StatusChamado.triagem:      [StatusChamado.em_andamento, StatusChamado.cancelado],
    StatusChamado.em_andamento: [StatusChamado.aguardando, StatusChamado.atrasado,
                                  StatusChamado.resolvido, StatusChamado.cancelado],
    StatusChamado.aguardando:   [StatusChamado.em_andamento, StatusChamado.cancelado],
    StatusChamado.atrasado:     [StatusChamado.em_andamento],
    StatusChamado.resolvido:    [StatusChamado.aberto],
    StatusChamado.cancelado:    []
}

ROLES_TRIAGEM = {RoleUsuario.tecnico, RoleUsuario.gestor, RoleUsuario.admin}


def validar_transicao(status_atual: StatusChamado, novo_status: StatusChamado):
    permitidos = TRANSICOES_VALIDAS.get(status_atual, [])
    if novo_status not in permitidos:
        raise HTTPException(
            status_code=400,
            detail=f"Transição inválida: '{status_atual}' -> '{novo_status}'. "
                   f"Permitidos: {[s.value for s in permitidos]}"
        )


def get_chamado_or_404(chamado_id: int, current_user: Usuario, db: Session) -> Chamado:
    chamado = db.query(Chamado).options(
        selectinload(Chamado.anexos),
        selectinload(Chamado.checklist_items),
    ).filter(
        Chamado.id == chamado_id,
        Chamado.tenant_id == current_user.tenant_id
    ).first()
    if not chamado:
        raise HTTPException(status_code=404, detail="Chamado não encontrado")
    return chamado


@router.post("/")
@limiter.limit("5/minute")
async def abrir_chamado(
    request: Request,
    background_tasks: BackgroundTasks,
    qr_id:             str        = Form(...),
    titulo:            str        = Form(...),
    descricao:         str        = Form(...),
    nome_solicitante:  str        = Form(...),
    email_solicitante: str        = Form(""),
    foto:              UploadFile = File(None),
    anexos:            list[UploadFile] = File(None),
    db: Session = Depends(get_db)
):
    ambiente = db.query(Ambiente).filter(
        Ambiente.qr_code_id == qr_id,
        Ambiente.ativo == True
    ).first()
    if not ambiente:
        raise HTTPException(status_code=404, detail="QR Code inválido")

    arquivos = []
    if foto and foto.filename:
        arquivos.append(foto)
    arquivos.extend([anexo for anexo in (anexos or []) if anexo and anexo.filename])

    if len(arquivos) > MAX_ANEXOS_ABERTURA:
        raise HTTPException(status_code=400, detail="Máximo de 5 anexos por chamado.")

    for arquivo in arquivos:
        mime_type = (arquivo.content_type or "").split(";")[0].strip().lower()
        if mime_type not in TIPOS_ANEXO_ABERTURA:
            raise HTTPException(
                status_code=400,
                detail="Arquivo inválido. Envie apenas JPG, PNG, WEBP ou PDF."
            )

    chamado = Chamado(
        tenant_id=ambiente.tenant_id, ambiente_id=ambiente.id,
        titulo=titulo, descricao=descricao,
        nome_solicitante=nome_solicitante, email_solicitante=email_solicitante,
        categoria=None, prioridade=None, sla_horas=None, sla_vence_em=None,
    )
    db.add(chamado)
    db.flush()

    foto_url = None
    for arquivo in arquivos:
        resultado = await fazer_upload(
            arquivo,
            "abertura",
            chamado.id,
            tipos_permitidos=TIPOS_ANEXO_ABERTURA,
        )
        db.add(ChamadoAnexo(
            chamado_id=chamado.id,
            url=resultado["url"],
            filename=resultado["filename"],
            nome_original=arquivo.filename,
            mime_type=resultado["mime_type"],
            tamanho_kb=resultado["tamanho_kb"],
            origem="abertura",
        ))
        if foto_url is None and resultado["mime_type"].startswith("image/"):
            foto_url = resultado["url"]

    if foto_url:
        chamado.foto_abertura_url = foto_url
    db.commit()
    db.refresh(chamado)

    registrar(db=db, chamado_id=chamado.id, acao="aberto",
              descricao=f"Chamado aberto por {nome_solicitante} via QR Code '{ambiente.nome}'")
    enviar_alerta(chamado, ambiente.nome)

    if chamado.email_solicitante:
        from app.services.email_service import enviar_email_chamado_aberto
        background_tasks.add_task(enviar_email_chamado_aberto,
            email=chamado.email_solicitante, nome=chamado.nome_solicitante,
            numero=chamado.id, titulo=chamado.titulo)

    return {"numero_chamado": chamado.id, "titulo": chamado.titulo,
            "mensagem": "Chamado registrado com sucesso. Voce recebera atualizacoes por e-mail."}


@router.post("/transcrever-audio")
@limiter.limit("3/minute")
async def transcrever_audio(
    request: Request,
    audio: UploadFile = File(...)
):
    mime_type = (audio.content_type or "").split(";")[0].strip().lower()
    if mime_type not in AUDIO_MIME_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Formato de áudio não permitido. Use a gravação do navegador."
        )

    conteudo = await audio.read()
    if not conteudo:
        raise HTTPException(
            status_code=400,
            detail="Áudio vazio. Tente gravar novamente ou digite a descrição manualmente."
        )

    if len(conteudo) > MAX_AUDIO_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Áudio muito grande. Limite máximo: 10MB."
        )

    if not settings.groq_api_key:
        raise HTTPException(status_code=503, detail=AUDIO_TRANSCRIPTION_ERROR)

    headers = {"Authorization": f"Bearer {settings.groq_api_key}"}
    data = {"model": "whisper-large-v3-turbo", "language": "pt"}
    filename = audio.filename or f"audio{AUDIO_MIME_EXTENSIONS[mime_type]}"
    files = {"file": (filename, conteudo, mime_type)}

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                GROQ_TRANSCRIPTION_URL,
                headers=headers,
                data=data,
                files=files,
            )
            response.raise_for_status()
    except httpx.HTTPError:
        raise HTTPException(status_code=502, detail=AUDIO_TRANSCRIPTION_ERROR)

    texto = response.json().get("text", "").strip()
    if not texto:
        raise HTTPException(
            status_code=422,
            detail="Não foi possível identificar fala no áudio. Tente novamente ou digite manualmente."
        )

    return {"texto": texto}


@router.patch("/{chamado_id}/triar")
def triar_chamado(
    chamado_id: int, background_tasks: BackgroundTasks,
    categoria:  CategoriaChamado  = Form(...),
    prioridade: PrioridadeChamado = Form(...),
    tecnico_id: int               = Form(...),
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role not in ROLES_TRIAGEM:
        raise HTTPException(status_code=403, detail="Sem permissao para triar chamados")

    chamado = get_chamado_or_404(chamado_id, current_user, db)
    validar_transicao(chamado.status, StatusChamado.triagem)

    tecnico = db.query(Usuario).filter(
        Usuario.id == tecnico_id, Usuario.tenant_id == current_user.tenant_id,
        Usuario.ativo == True
    ).first()
    if not tecnico:
        raise HTTPException(status_code=404, detail="Tecnico nao encontrado")

    sla_horas    = SLA_POR_PRIORIDADE[prioridade.value]
    sla_vence_em = datetime.utcnow() + timedelta(hours=sla_horas)

    chamado.categoria=categoria; chamado.prioridade=prioridade
    chamado.sla_horas=sla_horas; chamado.sla_vence_em=sla_vence_em
    chamado.tecnico_id=tecnico_id; chamado.status=StatusChamado.triagem
    chamado.classificado_em=datetime.utcnow(); chamado.classificado_por=current_user.id
    db.commit()

    if db.query(ChecklistItem).filter(ChecklistItem.chamado_id == chamado_id).count() == 0:
        template = CHECKLIST_TEMPLATES.get(categoria.value, CHECKLIST_TEMPLATES["outro"])
        for desc in template:
            db.add(ChecklistItem(chamado_id=chamado_id, descricao=desc))
        db.commit()
        total_cl = len(template)
    else:
        total_cl = db.query(ChecklistItem).filter(ChecklistItem.chamado_id == chamado_id).count()

    registrar(db, chamado_id, "triagem",
              f"Triagem: categoria={categoria.value}, prioridade={prioridade.value}, "
              f"SLA={sla_horas}h, tecnico={tecnico.nome}")

    if chamado.email_solicitante:
        from app.services.email_service import enviar_email_triagem
        background_tasks.add_task(enviar_email_triagem,
            email=chamado.email_solicitante, nome=chamado.nome_solicitante,
            numero=chamado.id, titulo=chamado.titulo, prioridade=prioridade.value,
            sla_horas=sla_horas, tecnico_nome=tecnico.nome)

    return {"mensagem": "Triagem realizada com sucesso", "chamado_id": chamado_id,
            "categoria": categoria.value, "prioridade": prioridade.value,
            "sla_horas": sla_horas, "sla_vence_em": sla_vence_em.isoformat(),
            "tecnico": tecnico.nome, "checklist_itens": total_cl}


@router.patch("/{chamado_id}/assumir")
def assumir_chamado(
    chamado_id: int,
    background_tasks: BackgroundTasks,
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    chamado = get_chamado_or_404(chamado_id, current_user, db)
    validar_transicao(chamado.status, StatusChamado.em_andamento)
    chamado.status=StatusChamado.em_andamento; chamado.tecnico_id=current_user.id
    chamado.assumido_em=datetime.utcnow()
    db.commit()
    registrar(db, chamado_id, "assumido", f"Assumido por {current_user.nome}")

    # Notifica solicitante que o tecnico assumiu o chamado
    if chamado.email_solicitante:
        from app.services.email_service import enviar_email_chamado_assumido
        background_tasks.add_task(
            enviar_email_chamado_assumido,
            email        = chamado.email_solicitante,
            nome         = chamado.nome_solicitante,
            numero       = chamado.id,
            titulo       = chamado.titulo,
            tecnico_nome = current_user.nome,
            sla_horas    = chamado.sla_horas,
            sla_vence_em = chamado.sla_vence_em,
        )

    return {"mensagem": "Chamado assumido com sucesso"}


@router.patch("/{chamado_id}/justificar-atraso")
def justificar_atraso(
    chamado_id:      int,
    background_tasks: BackgroundTasks,
    justificativa:   str      = Form(...),
    novo_prazo:      datetime = Form(...),
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    chamado = get_chamado_or_404(chamado_id, current_user, db)

    if chamado.status != StatusChamado.atrasado:
        raise HTTPException(status_code=400,
                            detail="Chamado nao esta em estado 'atrasado'")

    if novo_prazo <= datetime.utcnow():
        raise HTTPException(status_code=400,
                            detail="Novo prazo deve ser uma data futura")

    chamado.atraso_justificativa = justificativa
    chamado.novo_prazo           = novo_prazo
    chamado.status               = StatusChamado.em_andamento
    db.commit()

    registrar(db, chamado_id, "atraso_justificado",
              f"Novo prazo: {novo_prazo.isoformat()}. Justificativa: {justificativa}")

    if chamado.email_solicitante:
        from app.services.email_service import enviar_email_novo_prazo
        background_tasks.add_task(enviar_email_novo_prazo,
            email=chamado.email_solicitante, nome=chamado.nome_solicitante,
            numero=chamado.id, titulo=chamado.titulo,
            novo_prazo=novo_prazo, justificativa=justificativa)

    return {"mensagem": "Atraso justificado. Chamado retomado.",
            "novo_prazo": novo_prazo.isoformat()}


@router.patch("/{chamado_id}/checklist/{item_id}")
def concluir_item_checklist(
    chamado_id: int, item_id: int,
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    item = db.query(ChecklistItem).filter(
        ChecklistItem.id == item_id,
        ChecklistItem.chamado_id == chamado_id
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item nao encontrado")
    item.concluido = True
    db.commit()
    return {"mensagem": f"Item '{item.descricao}' concluido"}


@router.post("/{chamado_id}/checklist")
def adicionar_item_checklist(
    chamado_id: int,
    descricao: str = Form(...),
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    chamado = get_chamado_or_404(chamado_id, current_user, db)

    if chamado.status not in [StatusChamado.em_andamento, StatusChamado.triagem]:
        raise HTTPException(status_code=400,
                            detail="Checklist so pode ser editado durante atendimento")

    descricao = descricao.strip()
    if len(descricao) < 3:
        raise HTTPException(status_code=400, detail="Descricao muito curta (minimo 3 caracteres)")

    itens_tecnicos = db.query(ChecklistItem).filter(
        ChecklistItem.chamado_id == chamado_id,
        ChecklistItem.criado_por == "tecnico"
    ).count()

    if itens_tecnicos >= 5:
        raise HTTPException(status_code=400,
                            detail="Maximo de 5 itens personalizados atingido")

    item = ChecklistItem(chamado_id=chamado_id, descricao=descricao, criado_por="tecnico")
    db.add(item)
    db.commit()
    db.refresh(item)

    registrar(db, chamado_id, "checklist_adicionado",
              f"Item adicionado por {current_user.nome}: '{descricao}'")

    return {"id": item.id, "descricao": item.descricao, "concluido": False}


@router.delete("/{chamado_id}/checklist/{item_id}")
def remover_item_checklist(
    chamado_id: int, item_id: int,
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    item = db.query(ChecklistItem).filter(
        ChecklistItem.id == item_id,
        ChecklistItem.chamado_id == chamado_id,
        ChecklistItem.criado_por == "tecnico",
        ChecklistItem.concluido == False
    ).first()

    if not item:
        raise HTTPException(status_code=404,
                            detail="Item nao encontrado ou nao pode ser removido")

    total = db.query(ChecklistItem).filter(ChecklistItem.chamado_id == chamado_id).count()
    if total <= 2:
        raise HTTPException(status_code=400, detail="Checklist precisa ter no minimo 2 itens")

    db.delete(item)
    db.commit()
    return {"mensagem": "Item removido"}


@router.patch("/{chamado_id}/resolver")
async def resolver_chamado(
    chamado_id: int, background_tasks: BackgroundTasks,
    descricao_resolucao: str   = Form(...),
    foto_resolucao: list[UploadFile] = File(None),
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    chamado = get_chamado_or_404(chamado_id, current_user, db)
    validar_transicao(chamado.status, StatusChamado.resolvido)

    itens_pendentes = [i for i in chamado.checklist_items if not i.concluido]
    if itens_pendentes:
        raise HTTPException(status_code=400,
            detail=f"Checklist incompleto: {len(itens_pendentes)} item(ns) pendente(s)")

    fotos = [foto for foto in (foto_resolucao or []) if foto and foto.filename]
    if len(fotos) > 5:
        raise HTTPException(status_code=400, detail="Máximo de 5 fotos de evidência")

    foto_urls = []
    for foto in fotos:
        resultado = await fazer_upload(foto, "resolucao", chamado_id)
        foto_urls.append(resultado["url"])

    chamado.status=StatusChamado.resolvido; chamado.descricao_resolucao=descricao_resolucao
    chamado.foto_resolucao_url=json.dumps(foto_urls) if foto_urls else None
    chamado.checklist_ok=True
    chamado.resolvido_em=datetime.utcnow()
    db.commit()

    registrar(db, chamado_id, "resolvido",
              f"Resolvido por {current_user.nome}: {descricao_resolucao}")

    if chamado.email_solicitante:
        from app.services.email_service import enviar_email_chamado_resolvido
        background_tasks.add_task(enviar_email_chamado_resolvido,
            email=chamado.email_solicitante, nome=chamado.nome_solicitante,
            numero=chamado.id, titulo=chamado.titulo,
            descricao_resolucao=descricao_resolucao)

    return {"mensagem": "Chamado resolvido com evidencia registrada"}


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
        raise HTTPException(status_code=404, detail="Chamado nao encontrado")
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
        raise HTTPException(status_code=404, detail="Chamado nao encontrado")

    return TimelineResponse(
        chamado_id=chamado_id, titulo=chamado.titulo,
        status_atual=chamado.status, sla_vencido=chamado.sla_vencido,
        timeline=[TimelineItem(acao=e.acao, descricao=e.descricao, quando=e.criado_em)
                  for e in chamado.historico]
    )


@router.get("/", response_model=dict)
def listar_chamados(
    status: str = None, prioridade: str = None,
    page: int = 1, size: int = 20,
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Chamado).filter(Chamado.tenant_id == current_user.tenant_id)
    if status:
        query = query.filter(Chamado.status == status)
    if prioridade:
        query = query.filter(Chamado.prioridade == prioridade)

    total = query.count()
    items = (query
        .options(selectinload(Chamado.checklist_items),
                 selectinload(Chamado.anexos),
                 selectinload(Chamado.tecnico),
                 selectinload(Chamado.ambiente))
        .order_by(Chamado.aberto_em.desc())
        .offset((page - 1) * size).limit(size).all()
    )
    return {"items": [ChamadoResponse.model_validate(c) for c in items],
            "total": total, "page": page, "pages": max(1, -(-total // size))}
