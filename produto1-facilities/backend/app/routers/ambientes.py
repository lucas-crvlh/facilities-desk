from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.ambiente import Ambiente
from app.services.qrcode_service import gerar_qr_code

router = APIRouter(prefix="/ambientes", tags=["Ambientes"])


@router.post("/")
def criar_ambiente(
    nome: str,
    localizacao: str,
    tipo: str,
    tenant_id: int = 1,
    db: Session = Depends(get_db)
):
    """
    Cria um novo ambiente e gera o QR Code automaticamente.
    Retorna os dados do ambiente + o caminho da imagem do QR Code.
    """
    ambiente = Ambiente(
        tenant_id=tenant_id,
        nome=nome,
        localizacao=localizacao,
        tipo=tipo
    )
    db.add(ambiente)
    db.commit()
    db.refresh(ambiente)

    # Gera a imagem do QR Code
    qr_path = gerar_qr_code(ambiente.qr_code_id, nome)

    return {
        "id": ambiente.id,
        "nome": ambiente.nome,
        "localizacao": ambiente.localizacao,
        "tipo": ambiente.tipo,
        "qr_code_id": ambiente.qr_code_id,
        "qr_code_imagem": qr_path,
        "link_chamado": f"http://localhost:3000/chamado/{ambiente.qr_code_id}"
    }


@router.get("/")
def listar_ambientes(
    tenant_id: int = 1,
    db: Session = Depends(get_db)
):
    """
    Lista todos os ambientes ativos de um tenant.
    """
    return db.query(Ambiente).filter(
        Ambiente.tenant_id == tenant_id,
        Ambiente.ativo == True
    ).all()


@router.get("/{qr_id}")
def buscar_por_qr(qr_id: str, db: Session = Depends(get_db)):
    """
    Busca um ambiente pelo QR Code ID.
    Chamado quando o funcionário escaneia o QR Code.
    """
    ambiente = db.query(Ambiente).filter(
        Ambiente.qr_code_id == qr_id
    ).first()

    if not ambiente:
        raise HTTPException(
            status_code=404,
            detail="QR Code não encontrado ou inativo"
        )
    return ambiente


@router.delete("/{ambiente_id}")
def desativar_ambiente(ambiente_id: int, db: Session = Depends(get_db)):
    """
    Desativa um ambiente (soft delete — não apaga do banco).
    """
    ambiente = db.query(Ambiente).filter(
        Ambiente.id == ambiente_id
    ).first()

    if not ambiente:
        raise HTTPException(status_code=404, detail="Ambiente não encontrado")

    ambiente.ativo = False
    db.commit()
    return {"mensagem": f"Ambiente '{ambiente.nome}' desativado"}