import qrcode
import os

def gerar_qr_code(qr_id: str, nome_ambiente: str) -> str:
    """
    Gera a imagem PNG do QR Code para um ambiente.
    O QR Code aponta para a URL onde o funcionário
    vai abrir o chamado.

    Retorna o caminho do arquivo gerado.
    """
    # URL que o QR Code vai abrir no celular
    # Em produção: trocar pelo domínio real
    url = f"http://192.168.0.162:3001/chamado/{qr_id}"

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