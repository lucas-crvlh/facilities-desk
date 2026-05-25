from fastapi import FastAPI
from contextlib import asynccontextmanager
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine, SessionLocal
from app.models import Tenant, Usuario, Ambiente, Chamado, AuditoriaChamado, ChecklistItem
from app.routers import ambientes, chamados, qrcodes, tenants, auth
from app.services.sla_service import verificar_slas_vencidos

Base.metadata.create_all(bind=engine)

scheduler = AsyncIOScheduler()


@asynccontextmanager
async def lifespan(app: FastAPI):
    scheduler.add_job(
        lambda: verificar_slas_vencidos(SessionLocal()),
        trigger="interval",
        minutes=15,
        id="verificar_sla"
    )
    scheduler.start()
    print("✅ Scheduler de SLA iniciado")
    print("✅ Elus Facilities rodando")
    yield
    scheduler.shutdown()
    print("🔴 Scheduler encerrado")


app = FastAPI(
    title="Elus Facilities",
    description="Sistema de gestão de chamados de infraestrutura",
    version="1.0.0",
    lifespan=lifespan
)

# CORS — permite o frontend React acessar a API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Rotas versionadas
app.include_router(auth.router,      prefix="/api/v1")
app.include_router(tenants.router,   prefix="/api/v1")
app.include_router(ambientes.router, prefix="/api/v1")
app.include_router(chamados.router,  prefix="/api/v1")
app.include_router(qrcodes.router,   prefix="/api/v1")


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