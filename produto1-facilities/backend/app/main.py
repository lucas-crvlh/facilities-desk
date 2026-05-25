from fastapi import FastAPI
from contextlib import asynccontextmanager
from apscheduler.schedulers.asyncio import AsyncIOScheduler

from app.database import Base, engine, SessionLocal

# Importa os models para garantir que as tabelas sejam criadas
from app.models import (
    Tenant, Usuario, Ambiente,
    Chamado, AuditoriaChamado, ChecklistItem
)

# Importa os routers
from app.routers import ambientes, chamados, qrcodes, tenants

# Importa o serviço de SLA
from app.services.sla_service import verificar_slas_vencidos

# Cria todas as tabelas no banco ao iniciar
Base.metadata.create_all(bind=engine)

# Scheduler que roda tarefas automáticas em background
scheduler = AsyncIOScheduler()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Código que roda quando a API inicia e quando ela para.
    Aqui iniciamos o scheduler de verificação de SLA.
    """
    # Verifica SLAs vencidos a cada 15 minutos
    scheduler.add_job(
        lambda: verificar_slas_vencidos(SessionLocal()),
        trigger="interval",
        minutes=15,
        id="verificar_sla"
    )
    scheduler.start()
    print("✅ Scheduler de SLA iniciado")
    print("✅ Elus Facilities rodando")

    yield  # API fica rodando aqui

    scheduler.shutdown()
    print("🔴 Scheduler encerrado")


app = FastAPI(
    title="Elus Facilities",
    description="Sistema de gestão de chamados de infraestrutura",
    version="1.0.0",
    lifespan=lifespan
)

# Registra as rotas
app.include_router(tenants.router)
app.include_router(ambientes.router)
app.include_router(chamados.router)
app.include_router(qrcodes.router)


@app.get("/", tags=["Status"])
def root():
    return {
        "status": "online",
        "produto": "Elus Facilities",
        "versao": "1.0.0",
        "docs": "/docs"
    }


@app.get("/health", tags=["Status"])
def health():
    return {"status": "ok"}