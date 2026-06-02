from fastapi import FastAPI, Request
from contextlib import asynccontextmanager
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from app.routers import convites
from app.config import settings

from app.database import Base, engine, SessionLocal
from app.models import Tenant, Usuario, Ambiente, Chamado, AuditoriaChamado, ChecklistItem
from app.routers import ambientes, chamados, qrcodes, tenants, auth
from app.services.sla_service import verificar_slas_vencidos

Base.metadata.create_all(bind=engine)

scheduler = AsyncIOScheduler()
limiter = Limiter(key_func=get_remote_address)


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

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

origins = [o.strip() for o in settings.cors_origins.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router,      prefix="/api/v1")
app.include_router(tenants.router,   prefix="/api/v1")
app.include_router(ambientes.router, prefix="/api/v1")
app.include_router(chamados.router,  prefix="/api/v1")
app.include_router(qrcodes.router,   prefix="/api/v1")
app.include_router(convites.router, prefix="/api/v1")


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
