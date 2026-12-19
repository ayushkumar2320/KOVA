# KOVA® — Premium Streetwear E-Commerce Platform

A minimalist, full-stack streetwear e-commerce platform focused exclusively on heavyweight **T-shirts** and **Hoodies**.

## Design Tokens
- Background: `#F5F4F0`
- Primary: `#111111`
- Secondary: `#777777`
- Cards: `#FFFFFF`
- Borders: `#E5E5E5`
- Typography: **Manrope** / **Inter**

## Project Structure
```text
├── frontend/                       # React + Vite + Tailwind CSS + Redux Toolkit + Framer Motion
│   ├── public/images/              # Editorial campaign & studio lookbook photography (14 assets)
│   ├── .env.example                # VITE_API_URL & VITE_USE_MOCK_DATA template
│   └── src/
│       ├── components/             # Navbar, Footer, SearchOverlay, ProductCard,
│       │                           # QuantityStepper, SizeGuideModal, Toast, ScrollToTop
│       ├── data/products.js        # Centralized mock catalog, PRICE_RANGES & SIZE_GUIDES
│       ├── pages/                  # 10 page files serving 12 routes
│       ├── services/api.js         # Axios client with JWT interceptor
│       └── store/                  # Redux Toolkit slices (cart, wishlist, auth, ui)
└── backend/                        # Python + FastAPI + SQLAlchemy 2.0 (asyncpg) + Supabase PostgreSQL
    ├── certs/prod-ca-2021.crt      # Official Supabase Root 2021 CA (strict TLS verification)
    ├── app/
    │   ├── main.py                 # FastAPI app, CORS, Swagger docs, lifespan connect/dispose
    │   ├── core/
    │   │   ├── config.py           # Pydantic Settings env loader
    │   │   ├── errors.py           # Global structured JSON exception handlers
    │   │   └── security.py         # Supabase Auth JWT verification (JWKS / HS256)
    │   ├── database/
    │   │   ├── base.py             # SQLAlchemy 2.0 DeclarativeBase
    │   │   └── session.py          # AsyncEngine, async_sessionmaker, get_db & health check
    │   ├── dependencies/
    │   │   └── auth.py             # get_current_user & require_admin (reads `profiles.role`)
    │   ├── models/                 # SQLAlchemy 2.0 ORM models for all 10 Supabase tables
    │   │   ├── category.py         # categories
    │   │   ├── profile.py          # profiles
    │   │   ├── product.py          # products, product_variants
    │   │   ├── cart.py             # carts, cart_items
    │   │   ├── wishlist.py         # wishlists
    │   │   ├── order.py            # orders, order_items
    │   │   └── review.py           # reviews
    │   ├── schemas/                # Reusable Pydantic v2 schemas (common, product, auth)
    │   ├── routers/
    │   │   └── health.py           # GET /health & GET /api/v1/health
    │   └── services/               # Reserved for upcoming business logic
    ├── .env.example                # Environment variable template
    ├── .gitignore                  # Excludes .env, .venv, __pycache__
    └── requirements.txt
```

## Existing Supabase PostgreSQL Tables
`categories`, `profiles`, `products`, `product_variants`, `carts`, `cart_items`, `wishlists`, `orders`, `order_items`, `reviews`

*(Tables are managed in Supabase — FastAPI does not call `Base.metadata.create_all()`.)*

## Quick Start

### 1. Frontend
```powershell
cd frontend
npm install
npm run dev
```
Runs at `http://localhost:5173`. By default (`VITE_USE_MOCK_DATA=true`), the storefront uses local mock data and persists cart, wishlist, auth, and orders in `localStorage`.

### 2. Backend (FastAPI + SQLAlchemy 2.0 + Supabase PostgreSQL)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env   # set Supabase Session Pooler DATABASE_URL
uvicorn app.main:app --reload --port 8000
```
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **Health Check**: `http://localhost:8000/health` and `http://localhost:8000/api/v1/health`

## Roadmap
- Products & Categories API + Variant Inventory
- Cart, Wishlist & Orders APIs
- Live Supabase Auth + Frontend API wiring (`frontend/.env`)
- Cloudinary, Stripe, Redis, and Docker
