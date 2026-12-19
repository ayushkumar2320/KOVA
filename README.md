# KOVA® — Premium Streetwear E-Commerce Platform

A minimalist, full-stack streetwear e-commerce platform focused exclusively on heavyweight **T-shirts** and **Hoodies**.

## Design Tokens
- Background: `#F5F4F0`
- Primary: `#111111`
- Secondary: `#777777`
- Cards: `#FFFFFF`
- Borders: `#E5E5E5`
- Typography: **Manrope** / **Inter**

## Architecture
```text
React + Vite Frontend
  └─> FastAPI Backend (39 REST endpoints, Router -> Service -> Repository)
        └─> Official Supabase Python Client (HTTPS / PostgREST over port 443, verified TLS)
              └─> Supabase PostgreSQL (RLS + Atomic RPC transactions)
```

## Project Structure
```text
├── frontend/                           # React + Vite + Tailwind CSS + Redux Toolkit + Framer Motion
│   ├── public/images/                  # Editorial campaign & studio lookbook photography (14 assets)
│   └── src/                            # 10 page files (12 routes), 8 reusable components, Redux slices
└── backend/                            # Python + FastAPI + Supabase Python Client + Pydantic v2
    ├── supabase/migrations/
    │   ├── 001_rpc_transactions.sql    # Atomic checkout, cancel/restore stock & dashboard summary RPCs
    │   └── 002_rls_policies.sql        # Hardened least-privilege RLS policies & GRANTs (10 tables)
    ├── app/
    │   ├── main.py                     # FastAPI app, CORS, Swagger docs, lifespan connect/close
    │   ├── core/                       # config.py, errors.py, security.py (Supabase JWT verification)
    │   ├── database/                   # supabase_client.py, records.py
    │   ├── dependencies/               # auth.py (get_current_user, require_admin), services.py
    │   ├── repositories/               # 6 Supabase PostgREST repositories
    │   ├── services/                   # Pure business logic (auth, product, cart, wishlist, order, admin)
    │   ├── schemas/                    # Pydantic v2 request/response schemas
    │   └── routers/                    # 8 routers (health, auth, categories, products, cart, wishlist, orders, admin)
    ├── tests/                          # Isolated unit tests (mock repositories, never imported in app/)
    ├── .env.example
    └── requirements.txt
```

## Quick Start

### 1. Frontend
```powershell
cd frontend
npm install
npm run dev
```
Runs at `http://localhost:5173`. By default (`VITE_USE_MOCK_DATA=true`), the storefront uses local mock data and persists cart, wishlist, auth, and orders in `localStorage`.

### 2. Backend (FastAPI + Supabase HTTPS/PostgREST)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env   # set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY
uvicorn app.main:app --reload --port 8000
```
- **Swagger UI**: `http://localhost:8000/docs`
- **Health Check**: `http://localhost:8000/health` and `http://localhost:8000/api/v1/health`
- **Unit Tests**: `pytest -v` (isolated mock repositories)

## Supabase SQL Setup
Run both scripts in **Supabase Dashboard → SQL Editor** in order:
1. `backend/supabase/migrations/001_rpc_transactions.sql`
2. `backend/supabase/migrations/002_rls_policies.sql`

## Security Notes
- **Never** expose `SUPABASE_SERVICE_ROLE_KEY` in React / frontend code.
- All privileged RPCs are revoked from `PUBLIC`, `anon`, and `authenticated` and granted solely to `service_role`.
- RLS is enabled on all 10 tables; column-level `GRANT UPDATE (full_name, phone)` + trigger block profile role escalation.
