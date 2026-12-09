# Veridex — From Chaos to Action

> **Understand · Verify · Respond**  
> AI-Powered Intelligence & Verification Platform built with **Google Gemini**, **FastAPI**, **React + TypeScript**, **Firebase / SQLite**, and **Google Cloud Run**.

---

## Overview

Real-world emergencies, incidents, and breaking reports arrive unstructured, fragmented, and mixed with unverified rumors. **Veridex** acts as a universal intelligence bridge—converting messy **Text**, **Voice Recordings**, **Images**, and **Public URLs** into:

1. **Executive Summary & Extracted Entities/Events**
2. **Claim-Level Verification & Evidence Cards** *(Supported, Partially Supported, Contradicted, Unverified, Insufficient Evidence — zero fabricated citations)*
3. **Risk & Safety Assessment** *(with deterministic life-safety emergency escalations)*
4. **Interactive Action Checklist & Editable Intake Form** *(with Print/PDF & JSON export and Read-Aloud TTS)*

> **Core Safety Rule:** AI-generated text is never presented as independently verified truth. If no external evidence source is retrieved, claims are deterministically marked **Unverified** with zero manufactured URLs.

---

## Architecture

```text
React + TypeScript + Vite (Tailwind CSS, Framer Motion, Lucide, WCAG 2.1 AA)
        │  HTTPS + Firebase ID Token / Guest Session Header
        ▼
FastAPI Backend (Python 3.12+, Pydantic v2, Security Headers, SlowAPI Rate Limit)
        ├── Input Validation, Sanitization & SSRF URL Guardrails
        ├── Google Gemini API (google-genai) — Multimodal Extraction + Search Grounding
        ├── Deterministic Verification & Life-Safety Guardrails
        └── Storage Layer: SQLite (zero-config default) or Firebase Cloud Firestore
```

---

## Project Structure

```text
promptwars/
├── Dockerfile                  # Multi-stage Vite + FastAPI Cloud Run image (non-root, port 8080)
├── cloudbuild.yaml             # Google Cloud Build -> Artifact Registry -> Cloud Run
├── firestore.rules             # Strict per-user Firestore ownership rules
├── .env.example                # Environment variable template (no real secrets)
├── PRD.md                      # Complete Product Requirements & Evaluation Matrix
├── backend/
│   ├── app/
│   │   ├── main.py             # FastAPI app, middleware, static SPA fallback
│   │   ├── config.py           # Pydantic BaseSettings
│   │   ├── schemas.py          # Strict request/response & pipeline schemas
│   │   ├── middleware/         # Security headers, rate limiting, SSRF & upload guards
│   │   ├── routers/            # /api/health, /api/overview, /api/analyze*, /api/analyses*
│   │   └── services/           # Gemini 11-stage pipeline, URL fetcher, Auth, SQLite/Firestore
│   └── tests/                  # Pytest unit, security, guardrail & API lifecycle tests
└── frontend/
    └── src/
        ├── components/         # 12-section Landing Page + aligned Dashboard, Results & History
        ├── lib/                # API client & optional Firebase Auth SDK
        ├── data/               # Realistic demo chaos presets
        └── test/               # Vitest + Testing Library + axe-core WCAG tests
```

---

## Local Development Setup

### 1. Configure Environment
```bash
cp .env.example .env
# Set GEMINI_API_KEY in .env
```

### 2. Run Backend (FastAPI)
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate  |  macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8080
```

### 3. Run Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api/*` directly to `http://127.0.0.1:8080`.

---

## Running Tests & Quality Checks

### Backend
```bash
cd backend
ruff check app tests
pytest -v
```

### Frontend
```bash
cd frontend
npm run lint
npm run test
npm run build
```

---

## REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Cloud Run liveness & Gemini configuration check |
| `GET` | `/api/overview` | Real database metrics & recent activity |
| `POST` | `/api/analyze` | Analyze text or public URL via 11-stage Gemini pipeline |
| `POST` | `/api/analyze/multimodal` | Analyze uploaded image or voice recording |
| `GET` | `/api/analyses` | Search, filter, and sort user analyses |
| `GET` | `/api/analyses/{id}` | Retrieve full structured report |
| `POST` | `/api/analyses/{id}/save` | Bookmark/unbookmark report |
| `PATCH` | `/api/actions/{id}` | Toggle checklist task completion |
| `PATCH` | `/api/analyses/{id}/form` | Persist edits & confirmations on structured form |
| `DELETE` | `/api/analyses/{id}` | Delete report |

---

## Google Cloud Run Deployment

1. Enable required Google Cloud APIs:
   ```bash
   gcloud services enable run.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com cloudbuild.googleapis.com
   ```
2. Store your Gemini API key in **Google Secret Manager**:
   ```bash
   printf "YOUR_GEMINI_API_KEY" | gcloud secrets create gemini-api-key --data-file=-
   ```
3. Build & deploy to **Google Cloud Run** (or run `gcloud builds submit --config cloudbuild.yaml`):
   ```bash
   gcloud run deploy veridex \
     --source . \
     --region asia-south1 \
     --platform managed \
     --allow-unauthenticated \
     --port 8080 \
     --set-secrets GEMINI_API_KEY=gemini-api-key:latest
   ```
4. Verify live health endpoint:
   ```bash
   curl https://<your-cloud-run-url>/api/health
   ```
