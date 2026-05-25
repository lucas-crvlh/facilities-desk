from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from app.database import get_db
from app.models.tenant import Tenant

router = APIRouter(prefix="/tenants", tags=["Tenants"])


class TenantCreate(BaseModel):
    nome: str
    slug: str


class TenantResponse(BaseModel):
    id: int
    nome: str
    slug: str
    ativo: bool

    class Config:
        from_attributes = True


@router.post("/", response_model=TenantResponse)
def criar_tenant(tenant: TenantCreate, db: Session = Depends(get_db)):
    existente = db.query(Tenant).filter(Tenant.slug == tenant.slug).first()
    if existente:
        raise HTTPException(status_code=400, detail="Slug já existe")
    novo = Tenant(nome=tenant.nome, slug=tenant.slug)
    db.add(novo)
    db.commit()
    db.refresh(novo)
    return novo


@router.get("/", response_model=list[TenantResponse])
def listar_tenants(db: Session = Depends(get_db)):
    return db.query(Tenant).filter(Tenant.ativo == True).all()