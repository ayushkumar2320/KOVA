# KOVA®

**A premium multi-seller streetwear marketplace.**

KOVA® is a minimalist streetwear e-commerce platform focused on heavyweight T-shirts and hoodies. It combines a curated editorial storefront for shoppers with a dedicated Seller Studio for independent labels and an Admin Console for marketplace moderation, inventory integrity, and commission tracking.

---

## 1. Features

### Implemented Features

- **Customer Experience**
  - Editorial storefront (`#F5F4F0` / `#111111`) with responsive desktop, tablet, and mobile layouts.
  - Browse curated categories (`Oversized Tees`, `Regular Fit Tees`, `Graphic Tees`, `Basic Hoodies`, `Oversized Hoodies`, `Printed Hoodies`), filter by size/color/price, sort, and search with debounced queries.
  - Product detail view with variant-level color, size (`XS`–`XXL`), and live stock availability.
- **Shopping Cart & Wishlist**
  - Persistent backend-synced cart and wishlist for authenticated users (with safe guest-to-login cart/wishlist sync).
  - Authoritative server-side pricing, stock validation, and quantity capping.
- **Orders & Multi-Seller Checkout**
  - Single-cart checkout spanning multiple sellers in one customer order.
  - Atomic PostgreSQL RPC checkout (`create_order_from_cart`) with server-side pricing, commission/payout snapshots per `order_item`, and full rollback on insufficient stock.
  - Order history and eligible order cancellation with atomic stock restoration (`cancel_order_with_restoration`).
- **Authentication & Authorization**
  - Role-based access control (`customer`, `seller`, `admin`) enforced by Supabase Auth JWT/JWKS verification in FastAPI and Row-Level Security (RLS) in PostgreSQL.
  - 3-role login selector (`/login`), dedicated `/admin/login` portal, email confirmation support, and password recovery (`/forgot-password` & `/reset-password`).
- **Seller Dashboard & Product Management (`/seller`)**
  - Customer-to-seller onboarding (`/seller/apply`, `/seller/application`).
  - Approved seller workspace (`/seller`, `/seller/products`, `/seller/products/new`, `/seller/products/:id/edit`, `/seller/orders`, `/seller/settings`).
  - Variant & stock management (`color`, `size`, `stock`) and product image uploads to Supabase Storage (`product-images` bucket, 5 MB limit, magic-byte MIME validation for JPEG/PNG/WebP).
  - Seller-isolated order views showing only the seller's own order items.
- **Admin Dashboard & Moderation (`/admin`)**
  - Marketplace overview KPIs (`total_products`, `active_products`, `total_orders`, `total_users`, pending sellers/products).
  - Atomic seller onboarding moderation (`approve`, `reject`, `suspend`) via `admin_review_seller` RPC.
  - Product moderation queue (`approve` / `reject`), order overview, customer directory, and category CRUD.
- **Security & Performance**
  - Production API docs (`/docs`, `/redoc`, `/openapi.json`) automatically disabled when `ENVIRONMENT=production` or `DEBUG=false`.
  - Configurable sliding-window rate limiting (`RateLimitMiddleware`) with `X-Forwarded-For` anti-spoofing.
  - Route-level `React.lazy` code-splitting and Vite vendor `manualChunks`.

### Planned / Future Features

- **Online Payments**: Stripe checkout and seller payout disbursement (not yet integrated).
- **Production Transactional Email**: Amazon SES / Custom SMTP integration in Supabase Auth (configuration stage; not yet enabled in code).
- **Edge Caching & Containerization**: Redis caching and Docker deployment manifests.

---

## 2. Technology Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 18, Vite 6, Tailwind CSS 3 |
| **Routing & State** | React Router DOM 7, Redux Toolkit 2, Axios |
| **UI & Motion** | Framer Motion 11, Lucide React |
| **Backend** | Python 3.13, FastAPI, Pydantic v2, Uvicorn |
| **Database** | Supabase PostgreSQL (via HTTPS/PostgREST) |
| **Authentication** | Supabase Auth (JWT + JWKS `ES256`/`RS256` & `HS256`) |
| **Storage** | Supabase Storage (`product-images` bucket) |
| **Backend SDK** | Official `supabase` Python client (`>=2.10.0`) |
| **Email (Planned)** | Amazon SES / Custom SMTP (configuration stage) |

---

## 3. Architecture

```text
Customer / Seller / Admin (Browser)
               │
               ▼
     React 18 + Vite + Redux Toolkit
               │  HTTPS + Bearer JWT
               ▼
         FastAPI Backend
   (RateLimitMiddleware → CORS → Routers)
               │
               ▼
   Router → Service → Repository
               │  HTTPS (Port 443)
               ▼
     Supabase Python Client
        ┌──────┴──────────┐
        ▼                 ▼
   PostgREST /       Supabase Storage
   PostgreSQL       (`product-images`)
   (RLS + RPCs)
```

- **Authentication**: Users sign in via Supabase Auth (`@supabase/supabase-js`). Axios attaches the active Supabase access token (`Bearer <jwt>`) to protected FastAPI requests. FastAPI verifies the JWT signature via Supabase JWKS (`SUPABASE_URL`) and loads the authoritative `role` from `public.profiles`.
- **Database Access**: FastAPI communicates with Supabase PostgreSQL exclusively over HTTPS/PostgREST (`supabase` Python client) using `SUPABASE_SERVICE_ROLE_KEY` on the server side only. Transactional operations (multi-seller checkout, order cancellation, atomic seller approval) run inside PostgreSQL RPC functions.
- **Image Storage**: Approved sellers upload product images through FastAPI (`POST /api/v1/seller/products/{id}/images`), which validates file size (`<= 5 MB`) and magic-byte signatures (JPEG/PNG/WebP) before storing objects under `{seller_id}/{product_id}/` in the `product-images` bucket.

---

## 4. Project Structure

```text
bewakoof_store/
├── .gitignore
├── DEPLOYMENT.md                  # Production deployment & launch checklist
├── README.md
├── backend/
│   ├── .env.example               # Backend environment template
│   ├── .gitignore
│   ├── pytest.ini
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py                # FastAPI app factory, CORS, rate limiter, routers
│   │   ├── core/                  # Config, structured error handlers, rate limiter, JWT verification
│   │   ├── database/              # Supabase HTTPS client manager & record adapters
│   │   ├── dependencies/          # Auth (get_current_user, require_seller, require_admin) & DI
│   │   ├── repositories/          # PostgREST data access (product, cart, wishlist, order, seller, profile)
│   │   ├── routers/               # Versioned /api/v1 endpoints + /health
│   │   ├── schemas/               # Pydantic v2 request/response models
│   │   └── services/              # Business logic & ownership validation
│   ├── scripts/
│   │   └── seed_catalog.py        # Idempotent catalog seeder (6 categories, 10 products, 124 variants)
│   ├── supabase/
│   │   └── migrations/
│   │       ├── 001_rpc_transactions.sql
│   │       ├── 002_rls_policies.sql
│   │       ├── 003_multi_seller.sql
│   │       ├── 004_multi_seller_rls.sql
│   │       ├── 005_atomic_seller_review.sql
│   │       └── 006_fix_service_role_triggers.sql
│   └── tests/                     # Pytest suite with isolated in-memory mocks
└── frontend/
    ├── .env.example               # Frontend public environment template
    ├── index.html
    ├── package.json
    ├── tailwind.config.js
    ├── vite.config.js             # Build & vendor manualChunks configuration
    ├── public/images/             # Storefront & house-catalog photography
    └── src/
        ├── App.jsx                # Lazy-loaded routes & role-based route guards
        ├── lib/supabase.js        # Public Supabase Auth client & token refresh helper
        ├── services/api.js        # Axios client & domain API wrappers
        ├── store/                 # Redux Toolkit slices (auth, cart, wishlist, product, seller, ui)
        ├── utils/productAdapter.js
        ├── components/            # Navbar, Footer, ProductCard, layouts, route guards
        └── pages/
            ├── admin/             # AdminLoginPage & Admin Console pages
            ├── seller/            # Seller onboarding & Seller Studio pages
            └── *.jsx              # Storefront, auth, cart, wishlist, checkout, orders, profile
```

---

## 5. Installation and Setup

### Prerequisites
- **Node.js** 18+ and **npm**
- **Python** 3.11+
- A **Supabase** project with PostgreSQL, Auth, and Storage enabled

### 1. Clone the Repository

```bash
git clone https://github.com/ayushkumar2320/KOVA.git
cd KOVA
```

### 2. Configure Backend

```bash
cd backend
python -m venv .venv

# Windows (PowerShell)
.\.venv\Scripts\Activate.ps1
# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
```

Create `backend/.env` from `backend/.env.example` and fill in your Supabase credentials.

Start the FastAPI server:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Verify health check: `http://127.0.0.1:8000/health` (and Swagger UI in development at `http://127.0.0.1:8000/docs`).

### 3. Configure Frontend

```bash
cd ../frontend
npm install
```

Create `frontend/.env` from `frontend/.env.example` and fill in your public Supabase URL and anon key.

Start the Vite dev server:

```bash
npm run dev -- --host 127.0.0.1
```

Open `http://127.0.0.1:5173` in your browser.

### 4. Production Build & Tests

```bash
# Frontend production build
cd frontend
npm run build

# Backend syntax & unit test suite (mocked repositories)
cd ../backend
python -m compileall -q app
python -m pytest tests -v
```

---

## 6. Environment Variables

Never commit `.env` files or expose `SUPABASE_SERVICE_ROLE_KEY` in frontend code.

### Backend (`backend/.env` — see `backend/.env.example`)

| Variable | Description |
| --- | --- |
| `APP_NAME`, `APP_VERSION` | API service metadata |
| `ENVIRONMENT` | `development` or `production` (disables `/docs`, `/redoc`, `/openapi.json` in production) |
| `DEBUG` | `true` (dev) or `false` (prod) |
| `API_V1_PREFIX` | Defaults to `/api/v1` |
| `HOST`, `PORT` | Server bind host and port (`0.0.0.0` / `8000`) |
| `SUPABASE_URL` | Supabase project URL (`https://<PROJECT_REF>.supabase.co`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side secret/service-role key (backend only) |
| `SUPABASE_ANON_KEY` | Supabase public anon key |
| `SUPABASE_JWT_SECRET` | Optional legacy HS256 secret (leave empty when using JWKS) |
| `SUPABASE_TIMEOUT_SECONDS` | HTTP timeout for Supabase client (`15`) |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins |
| `RATE_LIMIT_ENABLED` | Enable/disable `RateLimitMiddleware` (`true`) |
| `RATE_LIMIT_WINDOW_SECONDS` | Sliding window duration in seconds (`60`) |
| `RATE_LIMIT_DEFAULT_MAX` | Max requests per window for read endpoints (`120`) |
| `RATE_LIMIT_SENSITIVE_MAX` | Max requests per window for sensitive mutations (`20`) |
| `RATE_LIMIT_UPLOAD_MAX` | Max requests per window for image uploads (`15`) |
| `TRUST_PROXY_HEADERS` | `false` locally; `true` only behind a trusted reverse proxy |
| `TRUSTED_PROXY_COUNT` | Number of trusted proxy hops for `X-Forwarded-For` (`1`) |

### Frontend (`frontend/.env` — see `frontend/.env.example`)

| Variable | Description |
| --- | --- |
| `VITE_API_BASE_URL` | FastAPI base URL (e.g. `http://localhost:8000/api/v1`) |
| `VITE_SUPABASE_URL` | Public Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Public Supabase anon/publishable key |

---

## 7. Database Setup

Run the SQL migrations in the **Supabase SQL Editor** in exact numerical order:

1. `backend/supabase/migrations/001_rpc_transactions.sql` — Atomic checkout (`create_order_from_cart`), cancellation with stock restoration (`cancel_order_with_restoration`), and admin summary RPC.
2. `backend/supabase/migrations/002_rls_policies.sql` — Least-privilege RLS policies and `GRANT` permissions for core catalog, cart, wishlist, and order tables.
3. `backend/supabase/migrations/003_multi_seller.sql` — Multi-seller schema (`sellers` table, `seller` role, product moderation columns, `order_items` commission/payout columns, `product-images` bucket config, and updated checkout RPC).
4. `backend/supabase/migrations/004_multi_seller_rls.sql` — Multi-seller RLS and Storage policies isolating seller products, order items, and storage paths.
5. `backend/supabase/migrations/005_atomic_seller_review.sql` — Atomic `admin_review_seller` RPC updating `sellers.status` and `profiles.role` in a single transaction.
6. `backend/supabase/migrations/006_fix_service_role_triggers.sql` — Trigger compatibility fix for `service_role` admin/backend updates.

Optional initial catalog seed (idempotent):

```bash
cd backend
python scripts/seed_catalog.py --dry-run
python scripts/seed_catalog.py
```

---

## 8. Authentication and Email

- **Supabase Auth**: Handles registration, sign-in (`signInWithPassword`), session refresh, and password recovery (`resetPasswordForEmail` → `/reset-password`).
- **Roles (`public.profiles.role`)**:
  - `customer`: Default role assigned on signup; can browse, shop, and apply to sell (`/seller/apply`).
  - `seller`: Assigned atomically when an admin approves a seller application via `admin_review_seller`.
  - `admin`: Assigned manually in Supabase (`UPDATE public.profiles SET role = 'admin' WHERE id = '<USER_UUID>';`) to grant `/admin` access.
- **Email Confirmation & Recovery**: Enabled in Supabase Auth. Ensure your production Redirect URLs include `/`, `/login`, `/profile`, and `/reset-password`.
- **SMTP / Amazon SES *(Planned / Configuration Stage)***: Supabase's built-in email service has strict development rate limits. For production, configure **Custom SMTP** in Supabase (**Authentication → SMTP Settings**) using **Amazon SES** (or another transactional provider such as Resend or Postmark). Detailed deployment steps are documented in [DEPLOYMENT.md](file:///c:/Users/ayush/Downloads/bewakoof_store/DEPLOYMENT.md).
