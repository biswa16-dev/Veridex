# PRODUCT REQUIREMENTS DOCUMENT (PRD)
# Veridex â€” AI-Powered Intelligence & Action Platform

**Tagline:** From Chaos to Action  
**Secondary Tagline:** Understand Â· Verify Â· Respond  
**Hackathon Challenge:** Hack2Skill Ã— Team PromptWars Ã— MACBEASE â€” *From Chaos to Action: The Gemini Life Bridge*  
**AI Engine:** Google Gemini  
**Deployment Requirement:** Google Cloud Run  
**Document Type:** Product Requirements Document & System Architecture  
**Version:** 1.0  
**Product Status:** Initial Development  

> **Official Challenge Mandate:** Build a practical Gemini-powered application that bridges human needs and complex systemsâ€”transforming messy, real-world information into clear, structured, and verified actions (summaries, checklists, alerts, or forms) that benefit society and potentially save lives, while remaining user-friendly, accessible, secure, and deployed on Google Cloud Run.

---

# 1. PRODUCT OVERVIEW

## 1.1 Product Description

Veridex is an AI-powered intelligence platform designed to transform messy, fragmented, and unstructured real-world information into meaningful, structured, and actionable intelligence.

Users can provide information through different input methods, including:
- Text descriptions.
- Voice recordings.
- Images and photographs.
- Documents and reports.
- News articles and URLs.
- Other supported contextual information.

The platform uses Google Gemini to understand the submitted information, extract important details, identify entities, summarize events, detect potential risks, and generate structured responses.

A separate verification layer evaluates claims against available evidence and trusted sources wherever possible.

Finally, Veridex converts the processed information into practical recommendations, response plans, alerts, and checklists.

> **Important principle:** AI-generated information must never automatically be presented as independently verified information.

## 1.2 Core Problem

Real-world information is often:
- Unstructured and difficult to understand.
- Distributed across different formats and platforms.
- Incomplete or contradictory.
- Difficult to verify quickly.
- Missing important context.
- Difficult to convert into immediate action.

Users frequently need to manually read, compare, organize, validate, and interpret information before making decisions. Veridex aims to simplify this process through one intelligent platform.

## 1.3 Proposed Solution

Build a unified AI platform that follows this workflow:

1. **Capture:** Collect information from different input sources.
2. **Understand:** Use Gemini to interpret and extract relevant information.
3. **Structure:** Convert unstructured content into organized data.
4. **Verify:** Evaluate important claims using available evidence and trusted sources.
5. **Assess:** Identify risks, missing information, contradictions, and uncertainty.
6. **Respond:** Generate useful recommendations and actionable checklists.
7. **Monitor:** Allow users to review, save, and revisit processed information.

---

# 2. PRODUCT OBJECTIVES

The primary objectives are:

1. Build a functional AI-powered information-processing platform.
2. Integrate Google Gemini for multimodal understanding and reasoning.
3. Support at least one complete unstructured-input workflow in the MVP.
4. Convert raw information into structured and readable outputs.
5. Implement an evidence-based verification system.
6. Clearly distinguish verified facts, user-provided information, AI-generated suggestions, and uncertain claims.
7. Generate relevant actions and recommendations from processed information.
8. Create a professional, modern, responsive user interface.
9. Implement secure backend APIs and data handling.
10. Deploy the complete application using Google Cloud Run.

## 2.1 Success Criteria

The product should demonstrate:
- Successful Gemini API integration.
- At least one fully working input-to-output workflow.
- Reliable extraction of structured information.
- Claim-level verification and evidence tracking where sources are available.
- Explicit uncertainty handling.
- Useful, context-aware action generation.
- Responsive and accessible UI.
- Secure handling of API keys and user information.
- Successful Google Cloud Run deployment.

---

# 3. TARGET USERS

### 3.1 General Users
People who need help understanding complicated information and converting it into practical next steps.

### 3.2 Emergency and Response Teams
People who need to organize incident reports, identify urgent information, and prepare response checklists.

### 3.3 Researchers and Analysts
People who need to extract information, organize evidence, compare claims, and identify inconsistencies.

### 3.4 Organizations
Teams that need to process incoming reports, documents, and information efficiently.

### 3.5 Decision-Makers
People who need structured summaries, risks, evidence, and recommendations before taking action.

---

# 4. PRODUCT SCOPE

## 4.1 MVP Features â€” Must Have
- Modern landing page.
- User dashboard.
- Text input processing.
- Gemini API integration.
- Structured information extraction.
- Claim identification.
- Evidence-based verification framework.
- Confidence and uncertainty indicators.
- Risk and priority assessment.
- Actionable recommendations.
- Generated checklists.
- Results dashboard.
- Processing history.
- Error handling.
- Responsive design.
- Backend API.
- Google Cloud Run deployment.

## 4.2 Advanced Features â€” Future Scope
- Voice recording and transcription.
- Image and document understanding.
- URL and news analysis.
- Multiple-source comparison.
- Real-time external data integration.
- Team collaboration.
- Live alerts and notifications.
- Advanced analytics.
- Export reports as PDF.
- Multilingual processing.
- Organization workspaces.
- User roles and permissions.

> **Development priority:** Complete one end-to-end workflow before implementing every advanced feature. Additional input types should only be shown as available when their integrations actually work.

---

# 5. WEBSITE INFORMATION ARCHITECTURE

Build the product with two main experiences:
1. Public marketing website.
2. Authenticated application dashboard.

## 5.1 Public Website Sections

### Section 1: Navigation Bar
- Veridex logo, Home, Features, How It Works, Use Cases, Technology, About, Sign In, Get Started CTA.
- Requirements: Sticky navigation, transparent or dark background, smooth scrolling, responsive mobile navigation, functional navigation links.

### Section 2: Hero Section
- **Main headline:** `FROM CHAOS TO ACTION.`
- **Supporting headline:** Turn fragmented information into structured intelligence and meaningful action.
- **Description:** Veridex uses advanced AI to understand complex information, evaluate evidence, identify uncertainty, and generate actionable responses.
- **CTAs:** Primary: `Start Processing` | Secondary: `Explore Platform`
- **Visual direction:** Dark futuristic interface, animated central intelligence core, connected input nodes (text, voice, images, documents), subtle particle animations, flowing data lines, restrained glowing accents, modern typography, premium AI startup aesthetic without excessive clutter that reduces readability.

### Section 3: Problem Statement
- **Heading:** `Information is everywhere. Clarity isn't.`
- Challenges: Information is fragmented, important details get lost, claims are difficult to validate, decisions require too much manual effort. Clean visual showing scattered information transforming into organized intelligence.

### Section 4: Solution
- **Heading:** `One intelligence layer. Multiple possibilities.`
- Explains how Veridex understands unstructured information, extracts relevant details, organizes important claims, evaluates available evidence, and generates practical next steps.

### Section 5: How It Works
Five-step process (each with icon, short title, one-line description, supporting visual):
1. **CAPTURE** â€” Submit information.
2. **UNDERSTAND** â€” Gemini interprets the input.
3. **VERIFY** â€” Evaluate claims against evidence.
4. **ASSESS** â€” Identify risks and uncertainty.
5. **RESPOND** â€” Generate actionable outputs.

### Section 6: Core Capabilities
Feature cards (do not label unsupported integrations as functional):
1. **Multimodal Input** â€” Process supported text, voice, images, and documents.
2. **Intelligent Extraction** â€” Extract entities, locations, dates, events, and important details.
3. **Claim Verification** â€” Evaluate claims using evidence and available trusted sources.
4. **Risk Intelligence** â€” Identify potential risks, urgency, contradictions, and missing information.
5. **Action Generation** â€” Generate recommendations and structured checklists.
6. **Structured Reporting** â€” Present processed information in organized reports.

### Section 7: Use Cases
Cards for Emergency response, Public information analysis, Research and investigation, Organizational reporting, Incident management, and Decision support (each explaining the problem, how Veridex processes it, and expected output).

### Section 8: Live Product Preview
Realistic product dashboard preview showing input panel, processing stages, extracted information, verification indicators, risk assessment, and recommended actions â€” clearly marked as demonstration data.

### Section 9: Trust and Transparency
- **Heading:** `Intelligence you can inspect.`
- Covers evidence-based verification, transparent source attribution, clear uncertainty indicators, separation of facts and AI suggestions, secure information handling, and human review for important decisions.

### Section 10: Technology Section
Show only technologies actually implemented: Google Gemini, React, TypeScript, Backend API, Database, Google Cloud Run.

### Section 11: Final CTA
- **Headline:** `Turn information into intelligence.`
- **Description:** Start transforming fragmented information into structured understanding and actionable responses.
- **CTA:** `Get Started`

### Section 12: Footer
Logo & tagline, Product links, Features, About, Privacy Policy, Terms of Service, Contact, Copyright information.

---

# 6. APPLICATION DASHBOARD

## 6.1 Dashboard Layout
- **Sidebar:** Overview, New Analysis, History, Saved Reports, Settings, Help & Support.
- **Top Navigation:** Veridex logo, Search, Notifications, User profile, Account settings.
- **Main Dashboard:** Welcome message, Quick processing CTA, Recent analyses, Processing statistics, Supported input methods, Recent activity.

## 6.2 Dashboard Overview Cards
Display real database values (no fabricated metrics): Total analyses, Completed analyses, Reports saved, Recent processing activity.

## 6.3 New Analysis Page
Heading: **`What would you like to understand?`**
Input options (prioritize working **Text** for MVP; enable Voice, Image, Document, URL only when implemented):
- **Text Input:** Large text area, clear placeholder, character count, input validation, Submit button, Example input button, Clear input button.
  - *Example:* `"Heavy rainfall has affected several areas. Roads are flooded, transportation is disrupted, and residents are reporting difficulties accessing essential supplies."`
- **Voice Input (Future/When Implemented):** Record/upload audio, status display, transcription, user transcript review before analysis.
- **Image Input (Future/When Implemented):** Upload & preview image, validate file type/size, Gemini multimodal interpretation.
- **Document Input (Future/When Implemented):** PDF/document upload, text extraction, preview, analysis.
- **URL Input (Future/When Implemented):** Fetch permitted public URLs via backend, extract readable text, show original link; never pretend a URL was accessed if fetching failed.

---

# 7. AI PROCESSING ENGINE

## 7.1 Gemini Integration
- Server-side only via Backend API; API keys stored in environment variables / Google Secret Manager (never exposed in frontend).
- Validate input before processing; handle API failures, rate limits, and malformed model responses; support configurable model selection (e.g., `gemini-2.5-flash`).

## 7.2 Processing Pipeline
Each stage reports an independent status:

```
RAW INPUT â†’ INPUT VALIDATION â†’ CONTENT EXTRACTION â†’ GEMINI UNDERSTANDING â†’ STRUCTURED DATA GENERATION â†’ CLAIM EXTRACTION â†’ EVIDENCE RETRIEVAL â†’ VERIFICATION ENGINE â†’ RISK ASSESSMENT â†’ ACTION GENERATION â†’ FINAL REPORT
```

## 7.3 Gemini Responsibilities & Guardrail
Gemini extracts summary, subject, entities, events, dates, locations, claims, missing context, contradictions, follow-up questions, and structured JSON actions.
> **Critical Rule:** Gemini must **not** independently declare a claim verified simply because it considers the claim likely to be true.

## 7.4 Structured Output Schema (Validated via Backend Schema)

```json
{
  "analysis_id": "unique_id",
  "status": "completed",
  "input_type": "text",
  "summary": "Short summary of the submitted information",
  "category": "incident",
  "entities": [
    {
      "name": "Example Location",
      "type": "location",
      "source_text": "Original supporting text"
    }
  ],
  "events": [
    {
      "description": "An event extracted from the input",
      "date": null,
      "location": null
    }
  ],
  "claims": [
    {
      "claim": "Example extracted claim",
      "status": "unverified",
      "confidence": null,
      "evidence": [],
      "explanation": "No independent evidence has been retrieved"
    }
  ],
  "risks": [
    {
      "description": "Potential risk",
      "severity": "medium",
      "reason": "Explanation",
      "evidence_status": "ai_assessed"
    }
  ],
  "missing_information": [],
  "recommendations": [],
  "action_checklist": [
    {
      "task": "Example recommended action",
      "priority": "high",
      "reason": "Why this action is relevant"
    }
  ],
  "alerts": [
    {
      "level": "caution",
      "title": "Localized Flooding & Supply Disruption",
      "message": "Verify local municipal advisories; escalate to emergency services if life safety is threatened.",
      "emergency_escalation": false
    }
  ],
  "structured_form": {
    "form_title": "Verified Incident / Response Intake Form",
    "fields": [
      {
        "label": "Incident Category",
        "value": "Flooding / Infrastructure Disruption",
        "verified": false,
        "requires_user_confirmation": true
      }
    ]
  },
  "limitations": []
}
```

---

# 8. VERIFICATION ENGINE

## 8.1 Purpose & Distinction
Evaluates extracted claims against available evidence and distinguishes:
- User-reported information
- Independently supported information
- Contradicted information
- Unverified information
- Insufficient evidence

## 8.2 Verification Statuses
- **Verified / Supported:** Available evidence from an identified source supports the claim.
- **Partially Supported:** Some elements are supported, but other details remain uncertain.
- **Contradicted:** Available evidence directly conflicts with the claim.
- **Unverified:** No sufficient independent evidence has been found.
- **Insufficient Evidence:** Available information is too limited for reliable assessment.

*(Not absolute guarantees of truth.)*

## 8.3 Evidence Structure
Every evidence item includes: `source_name`, `source_url` (if available), `publication_date` (if available), `retrieval_timestamp`, `relevant_excerpt`, `claim_reference`, `evidence_relationship`, and `source_reliability_notes`.

## 8.4 Verification Workflow
1. Extract claims â†’ 2. Identify verifiable claims â†’ 3. Retrieve evidence from available sources â†’ 4. Compare claim vs. evidence â†’ 5. Evaluate relevance & consistency via Gemini â†’ 6. Assign status â†’ 7. Save references â†’ 8. Display reasoning & limitations.
> **Important:** If no external evidence source is integrated, clearly display the claim as `unverified`. **Never** manufacture citations, URLs, source names, or evidence.

## 8.5 Confidence Indicators
Displayed separately from verification status (`High confidence`, `Medium confidence`, `Low confidence`, `Not enough information`) and never misrepresented as calibrated probabilities.

---

# 9. RISK AND PRIORITY ASSESSMENT

- Fields per risk: `description`, `severity` (`Critical`, `High`, `Medium`, `Low`, `Unknown`), `reason`, `supporting_information`, `evidence_status`, `recommended_response`.
- Never present AI risk estimates as official emergency or professional determinations; allow users to review and correct extracted information.

---

# 10. ACTION GENERATION ENGINE & CHECKLIST

- Fields per recommendation: `title`, `description`, `priority`, `reason`, `related_claim_or_risk`, `required_resources`, `human_review_required`.
- Interactive checklist allows checking/reopening tasks, viewing priority & linked recommendations, and persisting progress.
- Urgent/dangerous situations must direct users to emergency services or qualified authorities.

---

# 11. ANALYSIS RESULTS PAGE

Displays:
1. **Results Header:** Title, Analysis ID, status, input type, creation date, Export, Save.
2. **Summary Card:** Main summary, category, key details, context.
3. **Extracted Information:** Entities, locations, dates, events, keywords.
4. **Claim Verification Cards:** Distinct status badges, separate confidence indicator, evidence, source links, explanation, limitations.
5. **Risk Assessment:** Title, severity (accessible hierarchy, not color-only), reason, evidence status, suggested response.
6. **Recommended Actions & Interactive Checklist.**
7. **Missing Information:** Explicit gaps that would improve accuracy.
8. **Report Actions:** Save report, Export PDF, Copy summary, Share (if secure), Start new analysis.

---

# 12. HISTORY AND SAVED REPORTS

- Displays title, date, input type, processing status, category, short summary.
- Search, filter, sort by date, open, delete, and bookmark/save reportsâ€”scoped strictly to the authenticated user.

---

# 13. USER AUTHENTICATION & 14. DATABASE DESIGN

- **Auth (Firebase Authentication):** Sign up, login, logout, password reset, protected routes, session management (or explicit guest-mode MVP without fake persistence).
- **Database (Firebase Firestore):** Collections for `users`, `analyses`, `claims`, `recommendations`, and `reports`, with strict ownership checks, security rules, and schema validation.

---

# 15. SYSTEM ARCHITECTURE & FULL TECH STACK

## 15.1 Chosen Stack (Consistent, Single-Pipeline Architecture)

To maintain one clean, consistent architecture (per Section 15.1) with zero framework sprawl and rapid Google Cloud Run deployment:

| Layer | Chosen Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | **React 19 + TypeScript + Vite** | Fast SPA with strict typing for public landing page & authenticated dashboard |
| **Styling & Motion** | **Tailwind CSS v4 + Framer Motion + Lucide React** | Dark futuristic `#080B12` design system, restrained glow UI, responsive & accessible components |
| **Backend API** | **Python 3.12 + FastAPI + Uvicorn + Pydantic v2** | Async REST API, strict request/response & LLM JSON schema validation, clean modular pipeline |
| **AI Engine** | **Google Gemini (`google-genai` SDK, `gemini-2.5-flash`)** | Multimodal understanding, structured JSON extraction, and evidence-grounded verification |
| **Database & Auth** | **Firebase Firestore + Firebase Authentication (`firebase-admin` + `firebase` web SDK)** | User auth/JWT verification, persistent `analyses`, `claims`, `recommendations`, and `reports` |
| **Evidence Layer** | **Modular Evidence Retriever Interface** *(with explicit unverified fallback; optional Google Search / trusted RSS/API adapters)* | Prevents hallucinated citations; cleanly separates internal claims from externally verified ones |
| **Container & Cloud** | **Docker + Google Cloud Run + Artifact Registry + Secret Manager** | Multi-stage build (Vite static assets + FastAPI serving `/api/*` & SPA on port `8080`, or split Cloud Run services) |

## 15.2 System Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["React + TypeScript + Vite SPA (Tailwind CSS + Framer Motion)"]
        Landing["Public Website<br/>(Hero â€¢ Problem â€¢ Solution â€¢ Preview â€¢ Trust)"]
        Dash["Dashboard & New Analysis<br/>(Text MVP + Future Voice/Image/Doc/URL)"]
        Results["Results & Interactive Checklist<br/>(Claims â€¢ Evidence â€¢ Risks â€¢ Export)"]
        AuthSDK["Firebase Auth Client SDK"]
    end

    subgraph CloudRun["Google Cloud Run (FastAPI + Pydantic Backend, Port 8080)"]
        Middleware["Auth Middleware (Verify Firebase ID Token) + Rate Limiter"]
        Validate["Input Validator & Sanitizer"]
        Orch["11-Stage Pipeline Orchestrator"]
        GemExt["Gemini Understanding & Extraction Service<br/>(Strict JSON Schema)"]
        Evid["Evidence Retrieval Layer<br/>(Trusted Sources / Unverified Fallback)"]
        Verify["Verification & Risk Engine<br/>(Claim-vs-Evidence + Guardrails)"]
        ActionGen["Action & Checklist Generator"]
    end

    subgraph GCP["Google Cloud & Firebase Services"]
        GeminiAPI["Google Gemini API"]
        SecretMgr["Google Secret Manager<br/>(GEMINI_API_KEY)"]
        Firestore["Firebase Firestore<br/>(users â€¢ analyses â€¢ claims â€¢ recommendations â€¢ reports)"]
    end

    Client -->|"HTTPS + Bearer ID Token"| Middleware
    AuthSDK <--> Client
    Middleware --> Validate
    Validate --> Orch
    Orch --> GemExt
    GemExt <--> GeminiAPI
    Orch --> Evid
    Evid --> Verify
    Verify <--> GeminiAPI
    Verify --> ActionGen
    ActionGen --> Firestore
    SecretMgr -.->|"Injected at Runtime"| CloudRun
    ActionGen -->|"Validated JSON Report"| Results
```

## 15.3 11-Stage Processing Pipeline & Verification Flow

```mermaid
sequenceDiagram
    actor User
    participant UI as React Frontend
    participant API as FastAPI (/api/analyze)
    participant G as Google Gemini API
    participant E as Evidence Service
    participant DB as Firebase Firestore

    User->>UI: Submits unstructured text (with Firebase Auth token)
    UI->>API: POST /api/analyze
    API->>API: Stage 1-2: Auth check, rate limit, input validation & sanitization
    API->>G: Stage 3-5: Understand content, extract entities/events/claims (Structured JSON)
    G-->>API: Candidate Extraction JSON (validated via Pydantic)
    API->>E: Stage 6-7: Retrieve independent evidence for extracted claims
    alt External Evidence Found
        E-->>API: Real source excerpts, URLs, timestamps
        API->>G: Stage 8: Compare claim vs retrieved evidence (no invented sources)
        G-->>API: Status: supported / partially_supported / contradicted
    else No External Source Available
        E-->>API: Empty evidence set
        Note over API: Deterministic rule forces status = "unverified"<br/>Never fabricates URLs or citations
    end
    API->>G: Stage 9-10: Risk assessment + prioritized action checklist
    G-->>API: Risks & Actions (validated via Pydantic + safety disclaimers)
    API->>DB: Stage 11: Persist analysis, claims, recommendations
    API-->>UI: Complete structured report + per-stage status metadata
```

## 15.4 Firestore Data Model

```mermaid
erDiagram
    USERS ||--o{ ANALYSES : owns
    USERS ||--o{ REPORTS : saves
    ANALYSES ||--o{ CLAIMS : contains
    ANALYSES ||--o{ RECOMMENDATIONS : generates
    ANALYSES ||--o{ REPORTS : snapshots

    USERS {
        string user_id PK
        string name
        string email
        timestamp created_at
        json preferences
    }
    ANALYSES {
        string analysis_id PK
        string user_id FK
        string input_type
        string summary
        string category
        json extracted_data
        string processing_status
        timestamp created_at
        timestamp updated_at
    }
    CLAIMS {
        string claim_id PK
        string analysis_id FK
        string claim_text
        string verification_status
        string confidence
        string explanation
        json evidence
    }
    RECOMMENDATIONS {
        string recommendation_id PK
        string analysis_id FK
        string title
        string description
        string priority
        boolean completion_status
    }
    REPORTS {
        string report_id PK
        string analysis_id FK
        string user_id FK
        json report_content
        timestamp created_at
    }
```

## 15.5 Backend REST API Endpoints

| Method | Endpoint | Purpose | Auth & Ownership |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Cloud Run liveness & Gemini config check | Public |
| `POST` | `/api/analyze` | Validate input, run 11-stage Gemini + Verification pipeline, persist & return report | Required (or Guest Mode if enabled) |
| `GET` | `/api/analyses` | List user's analyses with search/filter/pagination | Owner-only (`user_id == uid`) |
| `GET` | `/api/analyses/{id}` | Retrieve full analysis report, claims, evidence, and checklist | Owner-only |
| `DELETE` | `/api/analyses/{id}` | Delete analysis and linked claims/recommendations | Owner-only |
| `POST` | `/api/analyses/{id}/save` | Bookmark/save snapshot to `reports` collection | Owner-only |
| `PATCH` | `/api/actions/{id}` | Toggle checklist item `completion_status` | Owner-only |

---

# 16. UI/UX DESIGN SYSTEM

- **Brand:** Veridex â€” *From Chaos to Action*
- **Color Palette:**
  - Primary Background: `#080B12`
  - Secondary Background: `#101622`
  - Card Background: `#141C29`
  - Primary Accent: `#8B5CF6`
  - Secondary Accent: `#22D3EE`
  - Main Text: `#F8FAFC`
  - Secondary Text: `#94A3B8`
  - Borders: `#273449`
- **Typography:** Headings `Space Grotesk` | Body `Inter` | Technical Labels `JetBrains Mono`
- **Accessibility & Responsiveness:** Full desktop/laptop/tablet/mobile support, keyboard navigation, visible focus states, WCAG-compliant contrast, screen-reader status labels, non-color-only severity indicators, actionable error recovery messages.

---

# 17â€“21. SECURITY, ERROR HANDLING, PERFORMANCE, TESTING & DEPLOYMENT

- **Security & Prompt-Injection Defense:** Treat all user inputs and fetched external content as untrusted data; system instructions cannot be overridden by uploaded content. Enforce server-side `GEMINI_API_KEY` via Google Secret Manager, Firebase ID token verification, ownership checks, strict Pydantic validation, MIME/size guards, and IP rate limiting.
- **Error Handling:** Explicit handling for empty/invalid inputs, Gemini timeouts/429s, malformed JSON, unavailable verification sources (`"Independent evidence could not be retrieved. This claim remains unverified."`), and Firestore/auth errorsâ€”never silently fabricating data.
- **Testing:** Frontend component/responsive/checklist tests; Backend Pytest suite for validation, auth, Firestore rules, and Gemini schema parsing; AI adversarial test suite (contradictions, missing context, false claims, unsupported claims).
- **Cloud Run Deployment:**
  1. Multi-stage `Dockerfile`: Node 20 builds React/Vite (`npm run build` â†’ `dist/`), Python 3.12 Slim runs FastAPI (`uvicorn`) serving `/api/*` and static SPA fallback on `$PORT` (`8080`).
  2. Push image to **Google Artifact Registry**.
  3. Store `GEMINI_API_KEY` and Firebase Admin credentials in **Google Secret Manager**.
  4. Deploy via `gcloud run deploy veridex --image ... --region ... --set-secrets GEMINI_API_KEY=gemini-api-key:latest`.

---

# 22â€“25. DELIVERABLES, MVP CHECKLIST & DEVELOPMENT PHASES

## Development Phases
- **Phase 1 â€” Foundation:** Repo setup (`frontend/` + `backend/`), `#080B12` design system, navigation, 12-section public landing page.
- **Phase 2 â€” Application Interface:** Dashboard overview, New Analysis page (Text MVP), Results page, History & Saved Reports.
- **Phase 3 â€” AI Integration:** FastAPI backend, `google-genai` integration, prompt engineering, Pydantic structured JSON validation.
- **Phase 4 â€” Intelligence Layer:** Claim extraction, evidence retrieval interface, verification status engine, risk assessment, interactive action generator.
- **Phase 5 â€” Data & Security:** Firebase Auth + Firestore collections, ownership rules, error handling, prompt-injection hardening.
- **Phase 6 â€” Testing & Deployment:** Frontend/backend/AI test suites, Docker build, Artifact Registry + Secret Manager + Cloud Run production deployment & verification.

## MVP Acceptance Criteria
- [ ] Public landing page (Sections 1â€“12) is functional and responsive.
- [ ] Application dashboard, New Analysis (text), Results, and History pages work end-to-end.
- [ ] Backend validates input, calls Gemini server-side, and enforces Pydantic structured JSON output.
- [ ] Claims are extracted and evaluated with explicit verification statuses (`unverified` clearly marked when no external source exists; zero fabricated citations).
- [ ] Risks and prioritized, interactive action checklists are generated with uncertainty & missing-info callouts.
- [ ] Authentication / ownership controls protect user data and API keys remain server-side.
- [ ] Deployed and verified live on **Google Cloud Run**.

> **Final Product Vision:** `INPUT â†’ UNDERSTANDING â†’ EVIDENCE â†’ INTELLIGENCE â†’ ACTION` â€” Build a working, transparent, verifiable intelligence platform, not just a UI prototype.

---

# 26. HACK2SKILL AI EVALUATION SCORE OPTIMIZATION MATRIX

The submission will be evaluated across **7 weighted automated & judge parameters**. Every architectural decision, code file, test, and deployment configuration in Veridex must explicitly satisfy all seven:

| Evaluation Parameter | Concrete Engineering Requirements in Veridex |
| :--- | :--- |
| **1. Code Quality** | â€¢ Strict TypeScript (`"strict": true`, zero `any`), ESLint + Prettier.<br>â€¢ Python 3.12 type hints, Pydantic v2 models, `ruff` linting, clean docstrings.<br>â€¢ Modular separation (`routers/`, `services/`, `schemas/`, `middleware/`, `components/`, `hooks/`), DRY shared helpers, zero dead code.<br>â€¢ Comprehensive `README.md` with setup, API docs, architecture diagrams, and run/test commands. |
| **2. Security** | â€¢ Zero hardcoded secrets; `.env.example` + `.gitignore` excluding `.env*` and service-account keys.<br>â€¢ Server-side `GEMINI_API_KEY` via **Google Secret Manager**; **Firebase ID Token** auth middleware + per-user ownership checks (`user_id == uid`).<br>â€¢ HTTP security headers middleware (`CSP`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`), strict CORS allowlist.<br>â€¢ Input sanitization, size/MIME limits, IP rate limiting (`slowapi`), prompt-injection delimiters treating input as untrusted data, non-root `USER` in `Dockerfile`. |
| **3. Efficiency** | â€¢ **Backend:** Async FastAPI (`async def`), shared `httpx.AsyncClient` lifespan pool, parallel async claim-verification (`asyncio.gather`), GZip response compression, input-hash TTL caching, multi-stage `Dockerfile` for sub-second Cloud Run startup.<br>â€¢ **Frontend:** Vite code-splitting (`React.lazy` + `Suspense`), memoized components, debounced search/filters, tree-shaken `lucide-react` icons. |
| **4. Testing** | â€¢ **Backend (`pytest` + `pytest-asyncio`):** Unit + API tests covering input validation, auth/ownership checks, verification status rules (never fabricating citations), risk severity logic, error states (429/timeout/malformed JSON), and mocked Gemini pipeline.<br>â€¢ **Frontend (`vitest` + React Testing Library + `vitest-axe`):** Component, form validation, checklist toggle, error-state, and automated WCAG accessibility tests.<br>â€¢ **CI Workflow (`.github/workflows/ci.yml`):** Automated lint, typecheck, `pytest`, and `vitest` on every push. |
| **5. Accessibility (WCAG 2.1 AA)** | â€¢ Semantic landmarks (`<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`), skip-to-content link.<br>â€¢ Full keyboard navigation, visible `focus-visible` outlines, `<label htmlFor>` associations, `aria-live` regions for processing & error feedback.<br>â€¢ Color contrast â‰¥ 4.5:1, non-color-only status badges (icon + text + pattern), `useReducedMotion()` support for Framer Motion, and optional **Read-Aloud (Web Speech TTS)** for results/checklists. |
| **6. Google Services** | â€¢ **Google Gemini API (`google-genai`):** `gemini-2.5-flash` with strict `response_schema` JSON output + optional **Google Search Grounding** for claim evidence.<br>â€¢ **Google Cloud Run:** Production `Dockerfile`, `cloudbuild.yaml`, `/api/health` readiness endpoint, `$PORT=8080`.<br>â€¢ **Google Artifact Registry & Secret Manager:** Image registry + runtime secret injection.<br>â€¢ **Firebase Authentication & Cloud Firestore:** Auth tokens, Firestore persistence (`users`, `analyses`, `claims`, `recommendations`, `reports`), and `firestore.rules`. |
| **7. Problem Statement Alignment** | â€¢ Direct 1:1 execution of *Hack2Skill Ã— Team PromptWars Ã— MACBEASE â€” "From Chaos to Action: The Gemini Life Bridge"*: bridges human needs and complex systems across societal/life-saving scenarios â†’ accepts â‰¥1 messy input (Text MVP + optional Voice/Image/URL when implemented) â†’ Gemini structured outputs covering **summaries, checklists, alerts, and auto-filled editable forms** â†’ **mandatory Verification Gate before suggesting actions** â†’ user-friendly, accessible, secure, and live on **Google Cloud Run**. |


