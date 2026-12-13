# Veridex — From Chaos to Action

> **Understand · Verify · Respond**  
> AI-Powered Intelligence, Verification & Action Platform built with **Google Gemini**, **FastAPI**, **React + TypeScript**, **Firebase Hosting**, and **Vercel**.

- **Live Web App (Firebase Hosting):** https://veridexgemini.web.app
- **Live Backend API (Vercel):** https://veridex-backend.vercel.app/api/health

---

## Overview

Real-world emergencies, incidents, and breaking reports arrive unstructured, fragmented, and mixed with unverified rumors. **Veridex** acts as a universal intelligence bridge—transforming messy **Text**, **Voice Recordings** (live mic capture or audio upload), **Images**, and **Public URLs** into structured, verified, and actionable outputs:

1. **Executive Summary & Extracted Context** — entities, events, timelines, locations, and keywords.
2. **Claim-Level Verification & Evidence Cards** — classifies claims as `Supported`, `Partially Supported`, `Contradicted`, `Unverified`, or `Insufficient Evidence` using Google Search grounding where available, without ever fabricating citations.
3. **Risk & Life-Safety Assessment** — severity levels (`Critical` -> `Low`) with deterministic emergency escalation alerts.
4. **Actionable Response Outputs** — interactive checklists, editable intake forms with human-confirmation gates, JSON/Print exports, and Read-Aloud TTS.

> **Core Safety Principle:** AI-generated text is never presented as independently verified fact. Unverified claims and missing context are explicitly flagged so humans remain in the decision loop.

---

## Security & Proxy Architecture

Veridex implements defense-in-depth across client, server, and outbound web boundaries:

```text
Client Browser (React + TypeScript + Vite)
   │  HTTPS / Same-Origin Proxy (/api/*)
   ▼
Reverse (Backward) Proxy Edge (Nginx + FastAPI ReverseProxyFirewallMiddleware)
   │  • Ignores spoofed X-Forwarded-For unless peer is in TRUSTED_PROXY_IPS
   │  • Blocks path traversal, dotfiles (/.env, /.git), scanners & HTTPoxy headers
   │  • Enforces pre-buffer Content-Length ceilings & origin-checked CSRF protection
   │  • Hardened headers: CSP, HSTS, X-Frame-Options: DENY, nosniff, CORP, no-store on /api/*
   ▼
FastAPI Application Layer (Python 3.12+ / Pydantic v2 / SlowAPI)
   │  • Rate-limited Auth: scrypt hashing, brute-force lockout, email OTP reset, Google OAuth 2.0
   │  • Gemini Multimodal + Verification Engine + Life-Safety Guardrails
   │  • Storage: SQLite (zero-config default) or Firebase Cloud Firestore
   ▼
Forward Proxy Egress Guard (forward_proxy.py / optional Squid Proxy)
   │  • Manual hop-by-hop redirect validation (max 3 hops — blocks Redirect-to-SSRF)
   │  • Denies private, loopback, link-local, CGNAT (100.64.0.0/10) & cloud metadata IPs
   │  • Restricts to HTTP(S) ports 80/443, strips internal headers & caps streamed bytes
   ▼
Public Web / Google Gemini API
```

---

## Project Structure

```text
veridex/
├── .dockerignore                # Excludes .git, nested .env* (keeps Docker same-origin), & local DBs
├── .env.example                 # Environment variable template (never commit real secrets)
├── firebase.json                # Firebase Hosting SPA & security header configuration
├── firestore.rules              # Per-user Firestore ownership rules
├── Dockerfile                   # Non-root multi-stage Nginx Reverse Proxy + FastAPI image (port 8080)
├── docker-compose.yml           # 3-tier isolated stack: Nginx <-> FastAPI (internal) <-> Squid
├── cloudbuild.yaml              # Google Cloud Build -> Artifact Registry -> Cloud Run pipeline
├── deploy/
│   ├── start.sh                 # Starts Uvicorn on 127.0.0.1:8000 behind Nginx on $PORT
│   ├── nginx/                   # Reverse proxy templates, rate zones & proxy header hardening
│   └── squid/                   # Outbound forward proxy ACLs blocking internal/metadata networks
├── backend/
│   ├── pyproject.toml           # Runtime dependencies, Ruff & Pytest configuration
│   ├── requirements.txt         # Pinned Python dependencies (runtime + CI/test tools)
│   ├── vercel.json              # Vercel Serverless FastAPI configuration
│   ├── app/
│   │   ├── main.py              # FastAPI entrypoint, trusted host, CORS, WAF & SPA fallback
│   │   ├── config.py            # Pydantic BaseSettings & Vercel /tmp SQLite handling
│   │   ├── schemas.py           # Strict request/response & report schemas
│   │   ├── middleware/          # ReverseProxyFirewallMiddleware, SecurityHeaders & SSRF checks
│   │   ├── routers/             # /api/health, /api/auth/*, /api/overview, /api/analyze*, /api/analyses*
│   │   └── services/            # Gemini pipeline, Forward Proxy fetcher, Auth security & SQLite/Firestore
│   └── tests/                   # Pytest API, auth security, SSRF, forward/reverse proxy & guardrail tests
└── frontend/
    ├── vite.config.ts           # Vite dev server with /api proxy to http://127.0.0.1:8080
    ├── .env.production.example  # Production VITE_API_BASE_URL template for Firebase Hosting
    └── src/
        ├── components/          # Landing page, Auth page/modal, Dashboard, New Analysis, Results & History
        ├── lib/                 # API client, audio/WAV normalization & optional Firebase SDK
        ├── data/                # Chaos demo presets
        └── test/                # Vitest + Testing Library + axe-core WCAG accessibility tests
```

---

## Getting Started Locally (After Cloning)

### Prerequisites
- **Git**
- **Python 3.12+**
- **Node.js 20+** and **npm**
- A **Google Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey)

### 1. Clone the Repository
```bash
git clone https://github.com/biswa16-dev/Veridex.git
cd Veridex
```

### 2. Create Your Environment File
Copy `.env.example` to `.env` in the repository root:

**Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
```

**macOS / Linux:**
```bash
cp .env.example .env
```

Open `.env` and fill in at minimum:
```env
GEMINI_API_KEY=your_actual_gemini_api_key
AUTH_SECRET_KEY=replace_with_a_long_random_hex_string
```

*(Optional features in `.env`: configure `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` for "Continue with Google", `SMTP_*` for Forgot Password OTP emails, or `STORAGE_BACKEND=firestore` with Firebase credentials for persistent cloud storage instead of local SQLite.)*

### 3. Start the Backend (Terminal 1)

**Windows (PowerShell):**
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8080
```

**macOS / Linux:**
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8080
```

Verify the backend is running by opening **http://127.0.0.1:8080/api/health** (`"status": "ok"` and `"gemini_configured": true`).

### 4. Start the Frontend (Terminal 2)
Open a **new terminal** in the project root:
```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser. Vite automatically proxies all `/api/*` calls to `http://127.0.0.1:8080`.

#### Alternative: Single-Port Production Preview Locally
If you prefer serving both the compiled React app and FastAPI backend together on `http://127.0.0.1:8080` (no separate Vite server needed):
```bash
cd frontend
npm install
npm run build
```
Then run `uvicorn app.main:app --port 8080` from `backend/` and open **http://127.0.0.1:8080**.

#### Alternative: Docker (Local Container or Isolated 3-Tier Stack)
Requires **Docker Desktop / Docker Engine** and a `.env` file at the project root (created from `.env.example`):

**Option A — Isolated 3-Tier Docker Compose Stack (Nginx + FastAPI + Squid):**
```bash
docker compose up --build
```
This launches **Nginx** (`nginx:1.27-alpine` on `:8080`) -> **Veridex FastAPI** (read-only rootfs using `/tmp/veridex.db` on an internal-only network) -> **Squid Forward Proxy** (`ubuntu/squid:7.2-26.04_stable` on `:3128`), serving the full app at **http://localhost:8080**. Run `docker compose down` to stop and clean up.

**Option B — Single All-in-One Container (`Dockerfile`):**
```bash
docker build -t veridex:latest .
docker run --rm -p 8080:8080 --env-file .env veridex:latest
```
Serves both the compiled React SPA and FastAPI behind Nginx at **http://localhost:8080**. *(Note: `.dockerignore` excludes `**/.env*` so any `frontend/.env.production` used for Firebase Hosting does not override same-origin `/api/*` inside Docker builds.)*

---

## Running Tests & Quality Checks

### Backend (`backend/`)
```bash
cd backend
ruff check app tests
pytest -v
```

### Frontend (`frontend/`)
```bash
cd frontend
npm run lint
npm run test
npm run build
```

---

## REST API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service liveness, Gemini status & proxy security flags |
| `POST` | `/api/auth/register` | Register account with `scrypt` password hashing (rate-limited) |
| `POST` | `/api/auth/login` | Authenticate user with brute-force lockout protection |
| `POST` | `/api/auth/forgot-password` | Generate 6-digit OTP reset code via configured SMTP |
| `POST` | `/api/auth/verify-otp` | Verify OTP and issue single-use password reset token |
| `POST` | `/api/auth/reset-password` | Complete password reset with complexity checks |
| `GET` | `/api/auth/google/url` | Generate CSRF-protected Google OAuth 2.0 login URL |
| `GET` | `/api/auth/google/callback` | Handle Google OAuth callback & issue signed Veridex token |
| `GET` | `/api/overview` | User dashboard statistics & recent processing activity |
| `POST` | `/api/analyze` | Process text or public URL through Gemini + Forward Proxy + Verification |
| `POST` | `/api/analyze/multimodal` | Process uploaded image or voice recording with validation |
| `GET` | `/api/analyses` | Search, filter, and date-sort user analysis history |
| `GET` | `/api/analyses/{id}` | Retrieve full structured analysis report |
| `POST` | `/api/analyses/{id}/save` | Bookmark or unbookmark a report |
| `PATCH` | `/api/actions/{id}` | Toggle checklist item completion status |
| `PATCH` | `/api/analyses/{id}/form` | Persist edits and confirmation flags on intake form |
| `DELETE` | `/api/analyses/{id}` | Delete a report owned by the current user |

---

## Deployment

### Option 1: Vercel (Backend) + Firebase Hosting (Frontend)
1. **Backend on Vercel:**
   ```bash
   cd backend
   vercel link
   # Add production env vars from .env (GEMINI_API_KEY, AUTH_SECRET_KEY, ENVIRONMENT=production, etc.)
   vercel --prod
   ```
2. **Frontend on Firebase Hosting:**
   Copy `frontend/.env.production.example` to `frontend/.env.production` with your Vercel backend URL (`VITE_API_BASE_URL=https://<your-backend>.vercel.app`), then build and deploy:
   ```bash
   cd frontend && npm run build && cd ..
   firebase deploy --only hosting
   ```
3. Set `FRONTEND_URL`, `ALLOWED_ORIGINS`, and `GOOGLE_REDIRECT_URI` on Vercel to match your live Firebase Hosting URL and add the callback URI in Google Cloud Console if using Google OAuth.

### Option 2: All-in-One Container on Google Cloud Run
```bash
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com
gcloud run deploy veridex --source . --region us-central1 --platform managed --allow-unauthenticated --port 8080
```
