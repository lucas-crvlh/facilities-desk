from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.ambiente import Ambiente
from app.services.qrcode_service import gerar_qr_code

router = APIRouter(prefix="/qrcodes", tags=["QR Codes"])


@router.get("/{qr_id}/imagem")
def baixar_qr_code(qr_id: str, db: Session = Depends(get_db)):
    """
    Retorna a imagem PNG do QR Code de um ambiente.
    Usar para imprimir e colar no local físico.
    """
    ambiente = db.query(Ambiente).filter(
        Ambiente.qr_code_id == qr_id
    ).first()

    if not ambiente:
        raise HTTPException(status_code=404, detail="QR Code não encontrado")

    # Regenera se o arquivo não existir
    nome_arquivo = ambiente.nome.lower().replace(" ", "_")
    path = f"qrcodes/{nome_arquivo}_{qr_id[:8]}.png"

    import os
    if not os.path.exists(path):
        path = gerar_qr_code(qr_id, ambiente.nome)

    return FileResponse(
        path,
        media_type="image/png",
        filename=f"qrcode_{ambiente.nome}.png"
    )


@router.post("/{ambiente_id}/regenerar")
def regenerar_qr_code(ambiente_id: int, db: Session = Depends(get_db)):
    """
    Regenera o QR Code de um ambiente.
    Útil se o QR Code físico foi danificado.
    """
    ambiente = db.query(Ambiente).filter(
        Ambiente.id == ambiente_id
    ).first()

    if not ambiente:
        raise HTTPException(status_code=404, detail="Ambiente não encontrado")

    path = gerar_qr_code(ambiente.qr_code_id, ambiente.nome)
    return {
        "mensagem": "QR Code regenerado",
        "arquivo": path
    }