import qrcode
import os

import qrcode
import os
from app.config import settings  # já existe no projeto

def gerar_qr_code(qr_id: str, nome_ambiente: str) -> str:
    # URL vem do .env — sem hardcode
    url = f"{settings.frontend_url}/chamado/{qr_id}"

    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=10,
        border=4
    )
    qr.add_data(url)
    qr.make(fit=True)

    img = qr.make_image(fill_color="black", back_color="white")

    # Cria a pasta se não existir
    os.makedirs("qrcodes", exist_ok=True)

    # Salva com o nome do ambiente para facilitar identificação
    nome_arquivo = nome_ambiente.lower().replace(" ", "_")
    path = f"qrcodes/{nome_arquivo}_{qr_id[:8]}.png"
    img.save(path)

    return path