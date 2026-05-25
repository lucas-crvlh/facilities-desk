from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.ambiente import Ambiente
from app.schemas.ambiente import AmbienteCreate, AmbienteResponse
from app.services.qrcode_service import gerar_qr_code
from app.core.deps import get_current_user
from app.models.usuario import Usuario

router = APIRouter(prefix="/ambientes", tags=["Ambientes"])


@router.post("/", response_model=AmbienteResponse)
def criar_ambiente(
    dados: AmbienteCreate,
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    ambiente = Ambiente(
        tenant_id=current_user.tenant_id,
        nome=dados.nome,
        localizacao=dados.localizacao,
        tipo=dados.tipo
    )
    db.add(ambiente)
    db.commit()
    db.refresh(ambiente)

    gerar_qr_code(ambiente.qr_code_id, dados.nome)

    return ambiente


@router.get("/", response_model=list[AmbienteResponse])
def listar_ambientes(
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(Ambiente).filter(
        Ambiente.tenant_id == current_user.tenant_id,
        Ambiente.ativo == True
    ).all()


@router.get("/{qr_id}")
def buscar_por_qr(qr_id: str, db: Session = Depends(get_db)):
    """
    Endpoint público — não exige autenticação.
    Chamado quando o funcionário escaneia o QR Code.
    """
    ambiente = db.query(Ambiente).filter(
        Ambiente.qr_code_id == qr_id,
        Ambiente.ativo == True
    ).first()

    if not ambiente:
        raise HTTPException(
            status_code=404,
            detail="QR Code não encontrado ou inativo"
        )
    return ambiente


@router.delete("/{ambiente_id}")
def desativar_ambiente(
    ambiente_id: int,
    current_user: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    ambiente = db.query(Ambiente).filter(
        Ambiente.id == ambiente_id,
        Ambiente.tenant_id == current_user.tenant_id
    ).first()

    if not ambiente:
        raise HTTPException(status_code=404, detail="Ambiente não encontrado")

    ambiente.ativo = False
    db.commit()
    return {"mensagem": f"Ambiente '{ambiente.nome}' desativado"}