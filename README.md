# facilities-desk

> Plataforma SaaS para gestão de chamados internos via QR Code, desenvolvida para implantação corporativa em ambientes de facilities, infraestrutura e manutenção predial.

[![Python](https://img.shields.io/badge/Python-3.10%2B-blue)]()
[![FastAPI](https://img.shields.io/badge/FastAPI-0.136-green)]()
[![React](https://img.shields.io/badge/React-19-blue)]()
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-ready-blue)]()
[![Status](https://img.shields.io/badge/Status-Implantado-brightgreen)]()

---

## Índice

1. [Sobre o Projeto](#1-sobre-o-projeto)
2. [Funcionalidades](#2-funcionalidades)
3. [Arquitetura](#3-arquitetura)
4. [Estrutura de Pastas](#4-estrutura-de-pastas)
5. [Stack](#5-stack)
6. [Como Executar](#6-como-executar)
7. [Fluxo de Uso](#7-fluxo-de-uso)
8. [Modelo de Dados](#8-modelo-de-dados)
9. [API](#9-api)
10. [Segurança](#10-segurança)
11. [Implantação Corporativa](#11-implantação-corporativa)

---

## 1. Sobre o Projeto

O **facilities-desk** é uma plataforma web full stack para abertura, triagem e acompanhamento de chamados internos em ambientes corporativos.

O fluxo central é simples: cada local físico — sala, equipamento, andar, setor — recebe um **QR Code único**. Quando um colaborador identifica um problema, escaneia o QR Code com o celular, preenche o chamado e o sistema notifica automaticamente a equipe técnica responsável.

A plataforma já está em operação em ambiente corporativo real, atendendo fluxos de facilities, manutenção predial e infraestrutura.

---

## 2. Funcionalidades

### Abertura de chamados
- Abertura via QR Code sem necessidade de login
- Formulário com título, descrição, foto e transcrição de voz
- Transcrição de áudio via Groq Whisper (fallback manual se indisponível)
- Upload de até 5 anexos por chamado (imagens e PDFs)
- Confirmação por e-mail ao solicitante

### Gestão de chamados
- Painel técnico com fila de chamados por status
- Triagem com definição de categoria, prioridade e técnico responsável
- Fluxo de status: `aberto → triagem → em andamento → resolvido`
- Checklist de resolução por categoria de chamado
- Registro de foto de resolução
- Histórico completo de auditoria por chamado

### SLA automático
- Prazos automáticos por prioridade: crítica (2h), alta (8h), média (24h), baixa (72h)
- Monitoramento de SLA a cada 15 minutos via APScheduler
- Escalonamento automático para gestor quando SLA vence
- Fluxo de justificativa de atraso com novo prazo

### Notificações por e-mail
- Chamado registrado
- Chamado assumido por técnico
- Chamado em triagem com prioridade e prazo
- Chamado resolvido com descrição da solução
- Alerta de atraso ao solicitante
- Novo prazo definido

### Gestão de ambientes e QR Codes
- Cadastro hierárquico de ambientes (prédio → andar → sala)
- Geração e regeneração de QR Codes por ambiente
- QR Codes vinculados à URL pública do frontend

### Multitenancy
- Suporte a múltiplas organizações no mesmo banco
- Isolamento de dados por tenant
- Sistema de convites para onboarding de usuários

### Autenticação
- JWT com expiração configurável
- Confirmação de e-mail no cadastro
- Redefinição de senha por e-mail
- Controle de acesso por papel: `admin`, `gestor`, `tecnico`

---

## 3. Arquitetura

```
Celular / Desktop
      ↓
  QR Code scan
      ↓
React Frontend (SPA)
      ↓
FastAPI Backend (REST API)
      ↓
PostgreSQL (dados) + Supabase Storage (arquivos)
      ↓
Groq Whisper (transcrição) + Gmail/Resend (e-mails)
      ↓
APScheduler (monitoramento SLA em background)
```

### Componentes principais

| Componente | Tecnologia | Responsabilidade |
|-----------|-----------|-----------------|
| Frontend | React 19 + Tailwind + Recharts | Interface web e mobile |
| Backend | FastAPI + SQLAlchemy + Alembic | API REST e regras de negócio |
| Banco | PostgreSQL | Persistência relacional |
| Storage | Supabase Storage | Fotos e anexos |
| Transcrição | Groq Whisper API | Áudio → texto |
| E-mail | Gmail SMTP / Resend | Notificações transacionais |
| Scheduler | APScheduler | Monitoramento de SLA |
| Auth | JWT + python-jose | Autenticação e autorização |

---

## 4. Estrutura de Pastas

```
facilities-desk/
│
├── produto1-facilities/
│   ├── backend/
│   │   ├── app/
│   │   │   ├── core/           # Dependências, segurança, JWT
│   │   │   ├── models/         # Modelos SQLAlchemy
│   │   │   │   ├── chamado.py  # Chamado, Status, Prioridade, SLA
│   │   │   │   ├── ambiente.py # Ambientes e QR Codes
│   │   │   │   ├── usuario.py  # Usuários e roles
│   │   │   │   ├── tenant.py   # Multitenancy
│   │   │   │   ├── anexo.py    # Upload de arquivos
│   │   │   │   ├── checklist.py
│   │   │   │   ├── auditoria.py
│   │   │   │   └── convite.py
│   │   │   ├── routers/        # Endpoints da API
│   │   │   │   ├── chamados.py
│   │   │   │   ├── ambientes.py
│   │   │   │   ├── auth.py
│   │   │   │   ├── qrcodes.py
│   │   │   │   ├── tenants.py
│   │   │   │   └── convites.py
│   │   │   ├── schemas/        # Validação Pydantic
│   │   │   ├── services/       # Lógica de negócio
│   │   │   │   ├── email_service.py
│   │   │   │   ├── sla_service.py
│   │   │   │   ├── qrcode_service.py
│   │   │   │   ├── storage_service.py
│   │   │   │   ├── auditoria_service.py
│   │   │   │   └── notificacao.py
│   │   │   ├── config.py       # Configurações via .env
│   │   │   ├── database.py     # Conexão SQLAlchemy
│   │   │   └── main.py         # Entrypoint FastAPI
│   │   ├── alembic/            # Migrações de banco
│   │   ├── .env.example
│   │   └── requirements.txt
│   │
│   ├── frontend/
│   │   ├── src/
│   │   │   ├── pages/          # Telas da aplicação
│   │   │   │   ├── Login.js
│   │   │   │   ├── Dashboard.js
│   │   │   │   ├── AbrirChamado.js
│   │   │   │   ├── DetalhesChamado.js
│   │   │   │   ├── Ambientes.js
│   │   │   │   ├── Relatorios.js
│   │   │   │   └── Convites.js
│   │   │   ├── api/api.js      # Cliente HTTP (axios)
│   │   │   └── components/
│   │   ├── .env.example
│   │   └── package.json
│   │
│   └── DEMO_MOBILE.md          # Guia de demo e testes
│
└── README.md
```

---

## 5. Stack

| Categoria | Tecnologia | Versão |
|-----------|-----------|--------|
| Backend | FastAPI | 0.136 |
| ORM | SQLAlchemy + Alembic | 2.0 |
| Validação | Pydantic | 2.x |
| Banco | PostgreSQL | — |
| Storage | Supabase | — |
| Auth | JWT (python-jose) + bcrypt | — |
| Rate limiting | SlowAPI | — |
| Scheduler | APScheduler | 3.x |
| Frontend | React | 19 |
| Estilização | Tailwind CSS | 3.4 |
| Gráficos | Recharts | 3.x |
| HTTP client | Axios | — |
| Transcrição | Groq Whisper API | — |
| E-mail | Gmail SMTP / Resend | — |
| QR Code | qrcode (Python) | 8.x |

---

## 6. Como Executar

### Pré-requisitos

- Python 3.10+
- Node.js 18+
- PostgreSQL

### Backend

```bash
cd produto1-facilities/backend
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # Linux/Mac
pip install -r requirements.txt
cp .env.example .env         # configure as variáveis
alembic upgrade head
uvicorn app.main:app --reload
```

### Frontend

```bash
cd produto1-facilities/frontend
npm install
cp .env.example .env         # configure REACT_APP_API_URL
npm start
```

### Variáveis de ambiente — backend

```env
DATABASE_URL=postgresql://usuario:senha@localhost/facilities_desk
SECRET_KEY=sua-chave-secreta
ACCESS_TOKEN_EXPIRE_MINUTES=480
FRONTEND_URL=http://localhost:3000
CORS_ORIGINS=http://localhost:3000

GROQ_API_KEY=           # transcrição de voz (opcional)
GMAIL_USER=             # envio de e-mails via Gmail
GMAIL_PASSWORD=         # senha de app do Gmail
RESEND_API_KEY=         # alternativa ao Gmail
SUPABASE_URL=           # storage de arquivos
SUPABASE_KEY=           # chave Supabase
```

### Variáveis de ambiente — frontend

```env
REACT_APP_API_URL=http://localhost:8000/api/v1
```

---

## 7. Fluxo de Uso

```
1. Admin cria tenant e cadastra ambientes
2. Sistema gera QR Code por ambiente
3. QR Code é impresso e fixado no local físico
4. Colaborador escaneia o QR Code com o celular
5. Preenche o chamado (texto, foto, voz)
6. Sistema notifica a equipe técnica por e-mail
7. Técnico faz triagem: define categoria, prioridade e SLA
8. Técnico assume o chamado e inicia o atendimento
9. SLA é monitorado automaticamente em background
10. Se SLA vencer, gestor é notificado e técnico deve justificar
11. Técnico resolve, preenche checklist e registra foto
12. Solicitante recebe e-mail de resolução
```

---

## 8. Modelo de Dados

### Status do chamado

| Status | Descrição |
|--------|-----------|
| `aberto` | Recém criado, aguarda triagem |
| `triagem` | Em análise pela equipe técnica |
| `em_andamento` | Técnico assumiu e está resolvendo |
| `aguardando` | Aguardando peça, acesso ou terceiro |
| `atrasado` | SLA vencido — técnico deve justificar |
| `resolvido` | Problema solucionado |
| `cancelado` | Chamado encerrado sem resolução |

### SLA por prioridade

| Prioridade | Prazo |
|-----------|-------|
| Crítica | 2 horas |
| Alta | 8 horas |
| Média | 24 horas |
| Baixa | 72 horas |

### Categorias de chamado

`elétrica` · `hidráulica` · `climatização` · `mobiliário` · `estrutural` · `segurança` · `outro`

---

## 9. API

A documentação interativa da API está disponível em:

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

### Principais endpoints

| Método | Endpoint | Descrição |
|--------|---------|-----------|
| `POST` | `/api/v1/auth/login` | Autenticação |
| `GET` | `/api/v1/chamados` | Listar chamados |
| `POST` | `/api/v1/chamados` | Abrir chamado |
| `PATCH` | `/api/v1/chamados/{id}/triagem` | Fazer triagem |
| `PATCH` | `/api/v1/chamados/{id}/assumir` | Assumir chamado |
| `PATCH` | `/api/v1/chamados/{id}/resolver` | Resolver chamado |
| `GET` | `/api/v1/ambientes` | Listar ambientes |
| `POST` | `/api/v1/qrcodes/{id}/gerar` | Gerar QR Code |
| `POST` | `/api/v1/convites` | Convidar usuário |

---

## 10. Segurança

- Autenticação JWT com expiração configurável
- Senhas com hash bcrypt
- Rate limiting nos endpoints públicos via SlowAPI
- CORS configurável por ambiente
- Variáveis sensíveis isoladas em `.env` (nunca commitadas)
- Controle de acesso por role em todos os endpoints protegidos
- Validação de dados de entrada via Pydantic
- Transições de status validadas por máquina de estados

---

## 11. Implantação Corporativa

O facilities-desk foi projetado para implantação em ambientes corporativos com múltiplas unidades ou setores.

### Multitenancy

A arquitetura suporta múltiplos tenants isolados no mesmo banco, permitindo que diferentes empresas ou unidades operem de forma independente na mesma instância.

### Checklist de implantação

- [ ] Provisionar banco PostgreSQL
- [ ] Configurar Supabase Storage para arquivos
- [ ] Configurar conta de e-mail (Gmail App Password ou Resend)
- [ ] Configurar variáveis de ambiente no servidor
- [ ] Executar migrações: `alembic upgrade head`
- [ ] Configurar HTTPS no servidor de produção
- [ ] Cadastrar tenant, ambientes e usuários iniciais
- [ ] Gerar e imprimir QR Codes por ambiente
- [ ] Testar fluxo completo antes do go-live

### Considerações para produção

- Usar HTTPS obrigatoriamente — necessário para microfone no Safari/iOS
- Configurar `FRONTEND_URL` com a URL pública real antes de gerar QR Codes
- QR Codes precisam ser regenerados se `FRONTEND_URL` mudar
- Configurar backup automático do PostgreSQL
- Monitorar logs do scheduler de SLA
