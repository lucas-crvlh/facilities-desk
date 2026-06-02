import uuid
import mimetypes
from fastapi import UploadFile, HTTPException
from supabase import create_client, Client
from app.config import settings

# Tipos de arquivo permitidos por categoria
TIPOS_PERMITIDOS = {
    "image/jpeg", "image/png", "image/webp", "image/gif",
    "video/mp4", "video/quicktime", "video/webm",
}

# Limites por tipo
LIMITES = {
    "image": 10 * 1024 * 1024,   # 10 MB
    "video": 50 * 1024 * 1024,   # 50 MB
}

def get_supabase() -> Client:
    return create_client(settings.supabase_url, settings.supabase_key)


async def fazer_upload(
    arquivo: UploadFile,
    pasta: str,           # ex: "abertura" ou "resolucao"
    chamado_id: int,
    tipos_permitidos: set[str] | None = None
) -> dict:
    """
    Faz upload de um arquivo para o Supabase Storage.
    Retorna dict com url, filename, mime_type e tamanho_kb.
    """
    conteudo = await arquivo.read()
    tamanho  = len(conteudo)

    # 1. Detectar MIME type real pelo conteúdo
    mime_type = arquivo.content_type or "application/octet-stream"

    # 2. Validar tipo permitido
    tipos_validos = tipos_permitidos or TIPOS_PERMITIDOS
    if mime_type not in tipos_validos:
        raise HTTPException(
            status_code=400,
            detail=f"Tipo de arquivo não permitido: {mime_type}. "
                   f"Aceitos: imagens (jpg, png, webp) e vídeos (mp4, mov)"
        )

    # 3. Validar tamanho
    tipo_base = mime_type.split("/")[0]  # "image" ou "video"
    limite    = LIMITES.get(tipo_base, 5 * 1024 * 1024)
    if tamanho > limite:
        raise HTTPException(
            status_code=413,
            detail=f"Arquivo muito grande. Limite: {limite // (1024 * 1024)}MB"
        )

    # 4. Gerar nome seguro e único
    extensao  = mimetypes.guess_extension(mime_type) or ".bin"
    extensao  = extensao.replace(".jpe", ".jpg")  # normalizar .jpe → .jpg
    filename  = f"{pasta}/{chamado_id}/{uuid.uuid4()}{extensao}"

    # 5. Upload para Supabase Storage
    supabase  = get_supabase()
    response  = supabase.storage.from_("elus-facilities").upload(
        path         = filename,
        file         = conteudo,
        file_options = {"content-type": mime_type}
    )

    # 6. Montar URL pública
    url = f"{settings.supabase_url}/storage/v1/object/public/elus-facilities/{filename}"

    return {
        "url":        url,
        "filename":   filename,
        "mime_type":  mime_type,
        "tamanho_kb": tamanho // 1024,
    }


def deletar_arquivo(filename: str):
    """Remove um arquivo do storage. Usado ao cancelar chamado, por exemplo."""
    try:
        supabase = get_supabase()
        supabase.storage.from_("elus-facilities").remove([filename])
    except Exception as e:
        print(f"Erro ao deletar arquivo {filename}: {e}")
