from sqlalchemy.orm import Session
from app.models.auditoria import AuditoriaChamado

def registrar(
    db: Session,
    chamado_id: int,
    acao: str,
    descricao: str,
    usuario_id: int = None
):
    """
    Registra qualquer evento no histórico do chamado.
    Deve ser chamado em toda ação relevante do sistema.

    Exemplos de acao:
    - "aberto"
    - "assumido"
    - "status_alterado"
    - "sla_vencido"
    - "escalado"
    - "resolvido"
    """
    evento = AuditoriaChamado(
        chamado_id=chamado_id,
        usuario_id=usuario_id,
        acao=acao,
        descricao=descricao
    )
    db.add(evento)
    db.commit()
    return evento