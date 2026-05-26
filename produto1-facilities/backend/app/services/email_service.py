import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from app.config import settings


def enviar_email(destinatario: str, assunto: str, html: str):
    msg = MIMEMultipart("alternative")
    msg["Subject"] = assunto
    msg["From"] = f"Elus Facilities <{settings.gmail_user}>"
    msg["To"] = destinatario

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
                <a href="{link}"
                   style="background-color: #1a1a2e; color: white; padding: 14px 32px;
                          border-radius: 8px; text-decoration: none; font-weight: bold;">
                    Confirmar E-mail
                </a>
            </div>
            <p style="color: #999; font-size: 12px;">Se você não criou esta conta, ignore este e-mail.</p>
        </div>
    </div>
    """
    enviar_email(email, "Confirme seu cadastro — Elus Facilities", html)


def enviar_email_chamado_aberto(email: str, nome: str, numero: int, titulo: str, sla_horas: int):
    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
        <div style="background-color: #1a1a2e; padding: 24px; border-radius: 12px 12px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 22px;">Elus Facilities</h1>
        </div>
        <div style="background: #f9f9f9; padding: 32px; border-radius: 0 0 12px 12px;">
            <h2 style="color: #1a1a2e;">Chamado #{numero} registrado</h2>
            <p style="color: #555;">Olá, <strong>{nome}</strong>. Seu chamado foi aberto com sucesso.</p>
            <div style="background: white; border-radius: 8px; padding: 16px; margin: 16px 0; border-left: 4px solid #1a1a2e;">
                <p style="margin: 0; color: #333;"><strong>Título:</strong> {titulo}</p>
                <p style="margin: 8px 0 0; color: #333;"><strong>SLA:</strong> {sla_horas} horas</p>
            </div>
            <p style="color: #999; font-size: 12px;">Você receberá atualizações conforme o chamado for atendido.</p>
        </div>
    </div>
    """
    enviar_email(email, f"Chamado #{numero} aberto — {titulo}", html)