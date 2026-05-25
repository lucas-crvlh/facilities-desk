from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from app.models.chamado import Chamado, SLA_POR_PRIORIDADE
from app.services.auditoria_service import registrar
from app.services.notificacao import enviar_alerta_escalonamento

def calcular_vencimento(prioridade: str) -> datetime:
    """
    Recebe a prioridade e retorna a data/hora exata
    em que o SLA vai vencer.
    Exemplo: prioridade "alta" = agora + 8 horas
    """
    horas = SLA_POR_PRIORIDADE.get(prioridade, 24)
    return datetime.utcnow() + timedelta(hours=horas)


def verificar_slas_vencidos(db: Session):
    """
    Roda automaticamente a cada 15 minutos.
    Busca chamados com SLA vencido que ainda não foram marcados.
    Para cada um: marca como vencido, escala e registra na auditoria.
    """
    agora = datetime.utcnow()

    chamados_vencidos = db.query(Chamado).filter(
        Chamado.sla_vence_em <= agora,
        Chamado.sla_vencido == False,
        Chamado.status.notin_(["resolvido", "cancelado"])
    ).all()

    for chamado in chamados_vencidos:
        chamado.sla_vencido = True
        chamado.escalado = True
        db.commit()

        registrar(
            db=db,
            chamado_id=chamado.id,
            acao="sla_vencido",
            descricao=f"SLA de {chamado.sla_horas}h vencido. Chamado escalado automaticamente."
        )

        enviar_alerta_escalonamento(chamado)

    if chamados_vencidos:
        print(f"[SLA] {len(chamados_vencidos)} chamado(s) escalado(s) automaticamente.")