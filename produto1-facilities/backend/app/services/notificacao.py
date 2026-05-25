# Hoje: log estruturado no console
# Próxima fase: trocar por SendGrid (email) ou WhatsApp Business API

def enviar_alerta(chamado, ambiente_nome: str):
    """
    Disparado quando um novo chamado é aberto.
    """
    print(f"""
    ┌─────────────────────────────────────────┐
    │  NOVO CHAMADO #{str(chamado.id).ljust(5)}                   │
    │  Local:      {ambiente_nome[:25].ljust(25)} │
    │  Problema:   {chamado.titulo[:25].ljust(25)} │
    │  Prioridade: {str(chamado.prioridade).ljust(25)} │
    │  SLA:        {str(chamado.sla_horas) + 'h'.ljust(24)} │
    │  Solicitante:{chamado.nome_solicitante[:25].ljust(25)} │
    └─────────────────────────────────────────┘
    """)


def enviar_alerta_escalonamento(chamado):
    """
    Disparado quando o SLA vence sem resolução.
    Na próxima fase: notifica gestor e diretor por email/WhatsApp.
    """
    print(f"""
    ⚠️  SLA VENCIDO — CHAMADO #{chamado.id}
    ─────────────────────────────────────
    Problema:   {chamado.titulo}
    Prioridade: {chamado.prioridade}
    Aberto em:  {chamado.aberto_em}
    Venceu em:  {chamado.sla_vence_em}
    → Escalado para coordenação
    ─────────────────────────────────────
    """)
    