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
├── frontend/                     # React + Vite + Tailwind CSS + Redux Toolkit + Framer Motion
│   ├── public/images/            # Editorial campaign & studio lookbook photography (14 assets)
│   ├── .env.example              # VITE_API_URL & VITE_USE_MOCK_DATA template
│   └── src/
│       ├── components/           # Navbar, Footer, SearchOverlay, ProductCard,
│       │                         # QuantityStepper, SizeGuideModal, Toast, ScrollToTop
│       ├── data/products.js      # Centralized mock catalog, PRICE_RANGES & SIZE_GUIDES
│       ├── pages/                # 10 page files serving 12 routes
│       ├── services/api.js       # Axios client with JWT interceptor
│       └── store/                # Redux Toolkit slices (cart, wishlist, auth, ui)
└── backend/                      # Python + FastAPI + Async PyMongo + Pydantic v2
    ├── app/
    │   ├── main.py               # FastAPI app, CORS, Swagger docs, lifespan connect/shutdown
    │   ├── core/
    │   │   ├── config.py         # Pydantic Settings env loader
    │   │   └── errors.py         # Global structured JSON exception handlers
    │   ├── database/
    │   │   └── connection.py     # AsyncMongoClient lifecycle, error sanitization & 7 collections
    │   ├── models/
    │   │   └── product.py        # Clothing document builder (per-color, per-size stock matrix)
    │   ├── schemas/
    │   │   ├── common.py         # HealthResponse, DatabaseStatus, ErrorResponse
    │   │   └── product.py        # ProductCreate, ProductUpdate, ProductResponse
    │   ├── routers/
    │   │   └── health.py         # GET /health & GET /api/v1/health
    │   ├── services/             # Reserved for upcoming business logic
    │   └── dependencies/         # Reserved for upcoming auth & DB dependencies
    ├── .env.example              # Environment variable template
    ├── .gitignore                # Excludes .env, .venv, __pycache__
    └── requirements.txt
```

## Initial MongoDB Collections
`users`, `products`, `categories`, `carts`, `orders`, `wishlists`, `reviews`

## Quick Start

### 1. Frontend
```powershell
cd frontend
npm install
npm run dev
```
Runs at `http://localhost:5173`. By default (`VITE_USE_MOCK_DATA=true`), the storefront uses local mock data and persists cart, wishlist, auth, and orders in `localStorage`.

### 2. Backend (FastAPI + Async PyMongo + MongoDB Atlas)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env   # set MONGODB_URI and a strong JWT_SECRET_KEY
uvicorn app.main:app --reload --port 8000
```
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **Health Check**: `http://localhost:8000/health` and `http://localhost:8000/api/v1/health`

## Troubleshooting MongoDB Atlas (`[WinError 64]` / `[WinError 10054]`)
If DNS SRV resolution and TCP port `27017` succeed but the TLS handshake is forcibly closed:
1. Open **MongoDB Atlas → Security → Network Access**.
2. Click **Add IP Address** → **Add Current IP Address** (or temporarily `0.0.0.0/0` for local development) and wait for the status to turn **Active**.
3. If the issue persists, check whether a VPN, corporate firewall, or antivirus TLS inspection tool is intercepting outbound port `27017`.

## Roadmap
- Authentication & Role-Based Access (`PyJWT` + `bcrypt`, `customer` / `admin`)
- Products & Categories API + Variant Inventory
- Cart, Wishlist & Orders APIs
- Live Frontend → Backend wiring (`frontend/.env`)
- Cloudinary, Stripe, Redis, and Docker
