import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from datetime import datetime
from app.config import settings


def enviar_email(destinatario: str, assunto: str, html: str):
    msg = MIMEMultipart("alternative")
    msg["Subject"]  = assunto
    msg["From"]     = f"Elus Facilities <{settings.gmail_user}>"
    msg["To"]       = destinatario
    msg["Reply-To"] = "noreply@facilities-desk.app"

    msg.attach(MIMEText(html, "html"))

    with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
        server.login(settings.gmail_user, settings.gmail_password)
        server.sendmail(settings.gmail_user, destinatario, msg.as_string())


def enviar_email_confirmacao(nome: str, email: str, token: str):
    link = f"{settings.frontend_url}/confirmar-email/{token}"
    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
        <div style="background-color: #1a1a2e; padding: 24px; border-radius: 12px 12px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 22px;">Elus Facilities</h1>
        </div>
        <div style="background: #f9f9f9; padding: 32px; border-radius: 0 0 12px 12px;">
            <h2 style="color: #1a1a2e;">Olá, {nome}!</h2>
            <p style="color: #555;">Seu cadastro foi criado. Clique no botão abaixo para confirmar seu e-mail e ativar sua conta.</p>
            <div style="text-align: center; margin: 32px 0;">
                <a href="{link}" style="background-color: #1a1a2e; color: white; padding: 14px 32px;
                   border-radius: 8px; text-decoration: none; font-weight: bold;">Confirmar E-mail</a>
            </div>
            <p style="color: #999; font-size: 12px;">Se você não criou esta conta, ignore este e-mail.</p>
        </div>
    </div>
    """
    enviar_email(email, "Confirme seu cadastro — Elus Facilities", html)


def enviar_email_chamado_aberto(email: str, nome: str, numero: int, titulo: str):
    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
        <div style="background-color: #1a1a2e; padding: 24px; border-radius: 12px 12px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 22px;">Elus Facilities</h1>
        </div>
        <div style="background: #f9f9f9; padding: 32px; border-radius: 0 0 12px 12px;">
            <h2 style="color: #1a1a2e;">Chamado #{numero} registrado ✅</h2>
            <p style="color: #555;">Olá, <strong>{nome}</strong>. Seu chamado foi registrado com sucesso.</p>
            <div style="background: white; border-radius: 8px; padding: 16px; margin: 16px 0; border-left: 4px solid #1a1a2e;">
                <p style="margin: 0; color: #333;"><strong>Número:</strong> #{numero}</p>
                <p style="margin: 8px 0 0; color: #333;"><strong>Problema:</strong> {titulo}</p>
            </div>
            <p style="color: #555;">Nossa equipe já foi notificada e analisará o problema em breve.
            Você receberá novos e-mails conforme o chamado for atendido.</p>
            <p style="color: #999; font-size: 12px; margin-top: 24px;">
                Este é um e-mail automático. Por favor, não responda esta mensagem.</p>
        </div>
    </div>
    """
    enviar_email(email, f"Chamado #{numero} registrado — {titulo}", html)


def enviar_email_triagem(
    email: str, nome: str, numero: int, titulo: str,
    prioridade: str, sla_horas: int, tecnico_nome: str
):
    cores = {"critica": "#dc2626", "alta": "#ea580c", "media": "#2563eb", "baixa": "#16a34a"}
    cor   = cores.get(prioridade, "#2563eb")

    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
        <div style="background-color: #1a1a2e; padding: 24px; border-radius: 12px 12px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 22px;">Elus Facilities</h1>
        </div>
        <div style="background: #f9f9f9; padding: 32px; border-radius: 0 0 12px 12px;">
            <h2 style="color: #1a1a2e;">Chamado #{numero} em andamento 🔧</h2>
            <p style="color: #555;">Olá, <strong>{nome}</strong>. Seu chamado foi analisado e está sendo atendido.</p>
            <div style="background: white; border-radius: 8px; padding: 16px; margin: 16px 0; border-left: 4px solid {cor};">
                <p style="margin: 0; color: #333;"><strong>Problema:</strong> {titulo}</p>
                <p style="margin: 8px 0 0; color: #333;"><strong>Prioridade:</strong>
                    <span style="color: {cor}; font-weight: bold;">{prioridade.upper()}</span></p>
                <p style="margin: 8px 0 0; color: #333;"><strong>Prazo de atendimento:</strong> até {sla_horas}h</p>
                <p style="margin: 8px 0 0; color: #333;"><strong>Técnico responsável:</strong> {tecnico_nome}</p>
            </div>
            <p style="color: #999; font-size: 12px; margin-top: 24px;">
                Este é um e-mail automático. Por favor, não responda esta mensagem.</p>
        </div>
    </div>
    """
    enviar_email(email, f"Chamado #{numero} em atendimento — {titulo}", html)


def enviar_email_novo_prazo(
    email: str, nome: str, numero: int, titulo: str,
    novo_prazo: datetime, justificativa: str
):
    """
    Disparado quando o técnico justifica o atraso e define novo prazo.
    Informa o solicitante que o problema ainda está sendo resolvido.
    """
    prazo_fmt = novo_prazo.strftime("%d/%m/%Y às %H:%M")

    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
        <div style="background-color: #ea580c; padding: 24px; border-radius: 12px 12px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 22px;">Elus Facilities</h1>
        </div>
        <div style="background: #f9f9f9; padding: 32px; border-radius: 0 0 12px 12px;">
            <h2 style="color: #1a1a2e;">Chamado #{numero} — Novo prazo definido</h2>
            <p style="color: #555;">Olá, <strong>{nome}</strong>. Houve um atraso no atendimento do seu chamado,
            mas nossa equipe está trabalhando para resolvê-lo.</p>

            <div style="background: white; border-radius: 8px; padding: 16px; margin: 16px 0; border-left: 4px solid #ea580c;">
                <p style="margin: 0; color: #333;"><strong>Problema:</strong> {titulo}</p>
                <p style="margin: 8px 0 0; color: #333;"><strong>Novo prazo:</strong>
                    <span style="color: #ea580c; font-weight: bold;">{prazo_fmt}</span></p>
                <p style="margin: 8px 0 0; color: #333;"><strong>Justificativa:</strong> {justificativa}</p>
            </div>

            <p style="color: #555;">Você será notificado assim que o chamado for resolvido.</p>
            <p style="color: #999; font-size: 12px; margin-top: 24px;">
                Este é um e-mail automático. Por favor, não responda esta mensagem.</p>
        </div>
    </div>
    """
    enviar_email(email, f"Chamado #{numero} — Novo prazo: {prazo_fmt}", html)


def enviar_email_chamado_resolvido(
    email: str, nome: str, numero: int,
    titulo: str, descricao_resolucao: str
):
    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
        <div style="background-color: #1a1a2e; padding: 24px; border-radius: 12px 12px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 22px;">Elus Facilities</h1>
        </div>
        <div style="background: #f9f9f9; padding: 32px; border-radius: 0 0 12px 12px;">
            <h2 style="color: #1a1a2e;">Chamado #{numero} resolvido ✅</h2>
            <p style="color: #555;">Olá, <strong>{nome}</strong>. Seu chamado foi concluído.</p>
            <div style="background: white; border-radius: 8px; padding: 16px; margin: 16px 0; border-left: 4px solid #16a34a;">
                <p style="margin: 0; color: #333;"><strong>Problema:</strong> {titulo}</p>
                <p style="margin: 8px 0 0; color: #333;"><strong>O que foi feito:</strong> {descricao_resolucao}</p>
            </div>
            <p style="color: #555;">Se o problema persistir, escaneie novamente o QR Code do local para abrir um novo chamado.</p>
            <p style="color: #999; font-size: 12px; margin-top: 24px;">
                Este é um e-mail automático. Por favor, não responda esta mensagem.</p>
        </div>
    </div>
    """
    enviar_email(email, f"Chamado #{numero} resolvido — {titulo}", html)


def enviar_email_chamado_assumido(
    email: str, nome: str, numero: int, titulo: str,
    tecnico_nome: str, sla_horas: int = None, sla_vence_em=None
):
    """
    Disparado quando o técnico assume o chamado.
    Informa o solicitante quem é o responsável e qual o prazo.
    """
    prazo_info = ""
    if sla_horas and sla_vence_em:
        from datetime import datetime
        vence = sla_vence_em if isinstance(sla_vence_em, str) else sla_vence_em.strftime('%d/%m/%Y %H:%M')
        prazo_info = f'<p style="margin: 8px 0 0; color: #333;"><strong>Prazo de atendimento:</strong> até {vence}</p>'

    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
        <div style="background-color: #1a1a2e; padding: 24px; border-radius: 12px 12px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 22px;">Elus Facilities</h1>
        </div>
        <div style="background: #f9f9f9; padding: 32px; border-radius: 0 0 12px 12px;">
            <h2 style="color: #1a1a2e;">Chamado #{numero} em atendimento 🔧</h2>
            <p style="color: #555;">Olá, <strong>{nome}</strong>. Um técnico assumiu seu chamado.</p>
            <div style="background: white; border-radius: 8px; padding: 16px; margin: 16px 0; border-left: 4px solid #f97316;">
                <p style="margin: 0; color: #333;"><strong>Problema:</strong> {titulo}</p>
                <p style="margin: 8px 0 0; color: #333;"><strong>Técnico responsável:</strong> {tecnico_nome}</p>
                {prazo_info}
            </div>
            <p style="color: #555;">Você será notificado assim que o chamado for resolvido.</p>
            <p style="color: #999; font-size: 12px; margin-top: 24px;">
                Este é um e-mail automático. Por favor, não responda esta mensagem.</p>
        </div>
    </div>
    """
    enviar_email(email, f"Chamado #{numero} em atendimento — {titulo}", html)


def enviar_email_chamado_atrasado_solicitante(
    email: str, nome: str, numero: int, titulo: str
):
    """
    Disparado quando o SLA vence.
    Informa o solicitante que houve um atraso mas a equipe está trabalhando.
    """
    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
        <div style="background-color: #dc2626; padding: 24px; border-radius: 12px 12px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 22px;">Elus Facilities</h1>
        </div>
        <div style="background: #f9f9f9; padding: 32px; border-radius: 0 0 12px 12px;">
            <h2 style="color: #1a1a2e;">Chamado #{numero} — Atualização de prazo</h2>
            <p style="color: #555;">Olá, <strong>{nome}</strong>. O prazo do seu chamado foi excedido.</p>
            <div style="background: white; border-radius: 8px; padding: 16px; margin: 16px 0; border-left: 4px solid #dc2626;">
                <p style="margin: 0; color: #333;"><strong>Problema:</strong> {titulo}</p>
                <p style="margin: 8px 0 0; color: #333;">Nossa equipe está trabalhando para resolver o mais breve possível.</p>
            </div>
            <p style="color: #555;">Você receberá uma atualização em breve com o novo prazo previsto.</p>
            <p style="color: #999; font-size: 12px; margin-top: 24px;">
                Este é um e-mail automático. Por favor, não responda esta mensagem.</p>
        </div>
    </div>
    """
    enviar_email(email, f"Chamado #{numero} — Atualização de prazo", html)
