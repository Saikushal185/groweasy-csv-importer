# GrowEasy — AI-Powered CSV Importer

Upload **any** CSV — a Facebook/Google Ads export, an Excel sheet, a real-estate CRM
dump, a hand-made spreadsheet — and an LLM intelligently maps its columns into the fixed
**GrowEasy CRM** schema. The hard part isn't parsing CSV; it's mapping wildly different
layouts and column names onto one canonical structure. That mapping is done by Google
**Gemini**, with deterministic server-side validation on top.

> **Position applied for:** Software Developer — **Intern** and **Full-Time**.

**🔗 Live app:** https://groweasy-csv-importer-7e4wtn20y-sai-kushals-projects-31f392a6.vercel.app
· **API:** https://groweasy-csv-importer-backend-production.up.railway.app

---

## ✨ Features

**Flow:** Upload → Preview (no AI) → **Confirm** → AI extraction → Result.

- **Step 1 — Upload:** drag & drop *and* file picker, `.csv` + size validation.
- **Step 2 — Preview:** client-side parse, shown in a responsive, virtualized table with
  **sticky headers** and horizontal/vertical scrolling. *No AI runs yet.*
- **Step 3 — Confirm:** the backend is only called after the user confirms.
- **Step 4 — Result:** AI-extracted CRM records in a second table, plus **total
  imported / total skipped** and per-row skip reasons.

**AI extraction (backend):**
- Accepts any CSV — **column names are never assumed**.
- Sends records to Gemini **in batches** with **retry + exponential backoff**.
- Enforces every CRM rule server-side (not just in the prompt):
  - `crm_status` coerced to one of the 4 allowed values, else blank.
  - `data_source` coerced to one of the 5 allowed values, else blank.
  - `created_at` kept only if `new Date(created_at)` parses it.
  - First email/mobile is primary; extras (and any leftover useful info) go into `crm_note`.
  - Newlines escaped (`\n`) so every record stays a single valid CSV row.
  - **Records with neither email nor mobile are skipped** and counted.
- Returns structured JSON: `{ records, totalImported, totalSkipped, skipped }`.

**Bonus implemented:** drag & drop, live progress indicator, **SSE streaming /
incremental parsing**, batch retry, **virtualized table**, **dark mode**, loading & error
states, unit tests, Docker + docker-compose, deployment, this README.

---

## 🧱 Tech stack

| Layer     | Tech |
|-----------|------|
| Frontend  | Next.js 14 (App Router), TypeScript, Tailwind, TanStack Table + Virtual, next-themes, PapaParse |
| Backend   | Node.js, Express, TypeScript, Zod, csv-parse, Multer |
| AI        | Google Gemini (`@google/generative-ai`) |
| Tests     | Vitest |
| Infra     | Docker, docker-compose |

The project is **stateless** — no database required.

---

## 📁 Structure

```
groweasy-csv-importer/
├── backend/
│   └── src/
│       ├── index.ts                  # Express app, CORS, error middleware
│       ├── routes/import.ts          # POST /api/import  +  /api/import/stream (SSE)
│       ├── services/csvParser.ts     # tolerant CSV → raw records (headers not assumed)
│       ├── services/geminiClient.ts  # Gemini wrapper (JSON mode, temperature 0)
│       ├── services/extractor.ts     # batching + retry + orchestration + progress
│       ├── prompts/extractionPrompt.ts  # ⭐ the extraction prompt (core deliverable)
│       └── lib/{crmSchema,validate}.ts  # schema, enums, deterministic rule enforcement
├── frontend/
│   └── src/
│       ├── app/page.tsx              # 4-step flow
│       ├── components/               # DropZone, DataTable, ImportSummary, ProgressBar…
│       └── lib/{csv,api,types}.ts
├── docker-compose.yml
└── README.md
```

---

## 🚀 Getting started

### Prerequisites
- Node.js 18+ and npm
- A **Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey)

### 1. Backend

```bash
cd backend
cp .env.example .env         # then set GEMINI_API_KEY
npm install
npm run dev                  # http://localhost:4000
```

### 2. Frontend

```bash
cd frontend
cp .env.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:4000
npm install
npm run dev                  # http://localhost:3000
```

Open http://localhost:3000 and upload a CSV. Sample files live in
`backend/samples/` (a clean GrowEasy export and a messy Facebook-style export).

### Run with Docker

```bash
export GEMINI_API_KEY=your_key
docker-compose up --build
# frontend → http://localhost:3000   backend → http://localhost:4000
```

---

## 🔌 API

### `POST /api/import`
Accepts one of:
- `multipart/form-data` with a `file` field (raw CSV), **or**
- `application/json` `{ "rows": [ { ...arbitrary columns... } ] }`, **or**
- `application/json` `{ "csv": "raw,csv,text\n..." }`

Returns:
```json
{
  "records": [ { "created_at": "...", "name": "...", "email": "...", ... } ],
  "totalImported": 4,
  "totalSkipped": 1,
  "skipped": [ { "rowIndex": 3, "reason": "No email and no mobile number", "raw": {...} } ]
}
```

### `POST /api/import/stream`
Same input, but streams progress over **Server-Sent Events**:
```
data: {"type":"progress","processedRows":20,"totalRows":100,...}
data: {"type":"done","result":{...}}
```

### CRM fields
`created_at, name, email, country_code, mobile_without_country_code, company, city,
state, country, lead_owner, crm_status, crm_note, data_source, possession_time,
description`

- `crm_status` ∈ `GOOD_LEAD_FOLLOW_UP · DID_NOT_CONNECT · BAD_LEAD · SALE_DONE`
- `data_source` ∈ `leads_on_demand · meridian_tower · eden_park · varah_swamy · sarjapur_plots`

---

## 🧪 Tests

```bash
cd backend  && npm test     # CSV parsing, rule enforcement, batching + retry
cd frontend && npm test     # client CSV parsing
```

---

## 🌐 Deployment

- **Frontend → Vercel** — root `frontend/`, set `NEXT_PUBLIC_API_URL` to the backend URL.
- **Backend → Railway / Render** — root `backend/`, set `GEMINI_API_KEY` and
  `FRONTEND_ORIGIN` (the Vercel URL, for CORS).

| Service  | URL |
|----------|-----|
| **Frontend (live app)** | https://groweasy-csv-importer-7e4wtn20y-sai-kushals-projects-31f392a6.vercel.app |
| **Backend (API)** | https://groweasy-csv-importer-backend-production.up.railway.app |

> CORS is intentionally open on the backend (a public, stateless demo API with no
> cookies/credentials). To lock it to a single origin, set `FRONTEND_ORIGIN` on the
> backend to the frontend URL.

---

## 🧠 How the AI mapping works

1. `csvParser` turns the upload into raw record objects, keeping whatever headers exist.
2. `extractor` splits records into batches and calls Gemini with a carefully engineered
   prompt (`prompts/extractionPrompt.ts`) that describes the CRM schema, the mapping
   rules, the allowed enums, and a few-shot example — with `responseMimeType:
   application/json` and `temperature: 0` for deterministic, parseable output.
3. `validate` deterministically enforces every rule on the model output, so the final
   result is guaranteed valid regardless of model drift, and applies the skip rule.
```
