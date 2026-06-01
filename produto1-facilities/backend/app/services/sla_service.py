from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from app.models.chamado import Chamado, StatusChamado, SLA_POR_PRIORIDADE
from app.services.auditoria_service import registrar


def verificar_slas_vencidos(db: Session):
    """
    Roda a cada 15 minutos via APScheduler.

    Fase 1 — SLA vencido:
      Chamados em triagem/em_andamento/aguardando com sla_vence_em no passado
      → status muda para 'atrasado'
      → técnico recebe e-mail pedindo justificativa

    Fase 2 — Atrasado há +24h sem resolução:
      Chamados em 'atrasado' com escalado_em > 24h atrás
      → gestor recebe e-mail de escalonamento
    """
    agora = datetime.utcnow()

    # ── Fase 1: detectar SLA vencido ────────────────────────────────
    vencidos = db.query(Chamado).filter(
        Chamado.sla_vence_em <= agora,
        Chamado.sla_vencido == False,
        Chamado.status.notin_([
            StatusChamado.resolvido,
            StatusChamado.cancelado,
            StatusChamado.atrasado
        ])
    ).all()

    for chamado in vencidos:
        chamado.sla_vencido = True
        chamado.escalado    = True
        chamado.escalado_em = agora
        chamado.status      = StatusChamado.atrasado
        db.commit()

        registrar(
            db=db,
            chamado_id=chamado.id,
            acao="sla_vencido",
            descricao=f"SLA de {chamado.sla_horas}h vencido. Chamado marcado como atrasado."
        )

        # Notifica técnico responsável
        _notificar_tecnico_atraso(chamado, db)

    # ── Fase 2: escalonamento para gestor após 24h ──────────────────
    limite_24h = agora - timedelta(hours=24)

    sem_resposta = db.query(Chamado).filter(
        Chamado.status == StatusChamado.atrasado,
        Chamado.escalado_em <= limite_24h,
        Chamado.gestor_notificado == False
    ).all()

    for chamado in sem_resposta:
        chamado.gestor_notificado    = True
        chamado.gestor_notificado_em = agora
        db.commit()

        registrar(
            db=db,
            chamado_id=chamado.id,
            acao="escalado_gestor",
            descricao="Gestor notificado: chamado atrasado há mais de 24h sem justificativa."
        )

        _notificar_gestor_escalonamento(chamado, db)

    total = len(vencidos) + len(sem_resposta)
    if total:
        print(f"[SLA] {len(vencidos)} vencido(s), {len(sem_resposta)} escalado(s) para gestor.")


def _notificar_tecnico_atraso(chamado: Chamado, db: Session):
    """E-mail para o técnico: SLA venceu, precisa justificar."""
    try:
        from app.models.usuario import Usuario
        from app.services.email_service import enviar_email
        from app.config import settings

        if not chamado.tecnico_id:
            return

        tecnico = db.query(Usuario).filter(Usuario.id == chamado.tecnico_id).first()
        if not tecnico or not tecnico.email:
            return

        link = f"{settings.frontend_url}/chamados/{chamado.id}/justificar"
        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
            <div style="background-color: #dc2626; padding: 24px; border-radius: 12px 12px 0 0; text-align: center;">
                <h1 style="color: white; margin: 0; font-size: 22px;">⚠️ SLA Vencido</h1>
            </div>
            <div style="background: #f9f9f9; padding: 32px; border-radius: 0 0 12px 12px;">
                <h2 style="color: #1a1a2e;">Chamado #{chamado.id} em atraso</h2>
                <p style="color: #555;">Olá, <strong>{tecnico.nome}</strong>. O prazo do chamado abaixo venceu.</p>
                <div style="background: white; border-radius: 8px; padding: 16px; margin: 16px 0; border-left: 4px solid #dc2626;">
                    <p style="margin: 0; color: #333;"><strong>Problema:</strong> {chamado.titulo}</p>
                    <p style="margin: 8px 0 0; color: #333;"><strong>SLA:</strong> {chamado.sla_horas}h</p>
                    <p style="margin: 8px 0 0; color: #333;"><strong>Venceu em:</strong> {chamado.sla_vence_em.strftime('%d/%m/%Y %H:%M')}</p>
                </div>
                <p style="color: #555;">Acesse o sistema para justificar o atraso e definir um novo prazo.</p>
                <div style="text-align: center; margin: 24px 0;">
                    <a href="{link}" style="background-color: #dc2626; color: white; padding: 14px 32px;
                       border-radius: 8px; text-decoration: none; font-weight: bold;">
                        Justificar Atraso
                    </a>
                </div>
                <p style="color: #999; font-size: 12px;">Este é um e-mail automático. Por favor, não responda.</p>
            </div>
        </div>
        """
        enviar_email(tecnico.email, f"⚠️ SLA Vencido — Chamado #{chamado.id}", html)
    except Exception as e:
        print(f"[SLA] Erro ao notificar técnico chamado #{chamado.id}: {e}")


def _notificar_gestor_escalonamento(chamado: Chamado, db: Session):
    """E-mail para todos os gestores do tenant: chamado atrasado há +24h."""
    try:
        from app.models.usuario import Usuario, RoleUsuario
        from app.services.email_service import enviar_email
        from app.config import settings

        gestores = db.query(Usuario).filter(
            Usuario.tenant_id == chamado.tenant_id,
            Usuario.role.in_([RoleUsuario.gestor, RoleUsuario.admin, RoleUsuario.diretor]),
            Usuario.ativo == True
        ).all()

        if not gestores:
            return

        tecnico_nome = "Não atribuído"
        if chamado.tecnico_id:
            tecnico = db.query(Usuario).filter(Usuario.id == chamado.tecnico_id).first()
            if tecnico:
                tecnico_nome = tecnico.nome

        link = f"{settings.frontend_url}/chamados/{chamado.id}"
        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
            <div style="background-color: #7c3aed; padding: 24px; border-radius: 12px 12px 0 0; text-align: center;">
                <h1 style="color: white; margin: 0; font-size: 22px;">🚨 Escalonamento</h1>
            </div>
            <div style="background: #f9f9f9; padding: 32px; border-radius: 0 0 12px 12px;">
                <h2 style="color: #1a1a2e;">Chamado #{chamado.id} sem resolução há +24h</h2>
                <p style="color: #555;">Este chamado está atrasado e não recebeu justificativa nas últimas 24 horas.</p>
                <div style="background: white; border-radius: 8px; padding: 16px; margin: 16px 0; border-left: 4px solid #7c3aed;">
                    <p style="margin: 0; color: #333;"><strong>Problema:</strong> {chamado.titulo}</p>
                    <p style="margin: 8px 0 0; color: #333;"><strong>Prioridade:</strong> {chamado.prioridade}</p>
                    <p style="margin: 8px 0 0; color: #333;"><strong>Técnico:</strong> {tecnico_nome}</p>
                    <p style="margin: 8px 0 0; color: #333;"><strong>SLA venceu em:</strong> {chamado.sla_vence_em.strftime('%d/%m/%Y %H:%M')}</p>
                </div>
                <div style="text-align: center; margin: 24px 0;">
                    <a href="{link}" style="background-color: #7c3aed; color: white; padding: 14px 32px;
                       border-radius: 8px; text-decoration: none; font-weight: bold;">
                        Ver Chamado
                    </a>
                </div>
                <p style="color: #999; font-size: 12px;">Este é um e-mail automático. Por favor, não responda.</p>
            </div>
        </div>
        """
        for gestor in gestores:
            enviar_email(gestor.email, f"🚨 Escalonamento — Chamado #{chamado.id} sem resposta", html)

    except Exception as e:
        print(f"[SLA] Erro ao notificar gestores chamado #{chamado.id}: {e}")