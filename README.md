<div align="center">

# 🌱 GrowEasy — AI-Powered CSV Importer

**Upload any CSV. AI maps it into the GrowEasy CRM schema.**

Facebook / Google Ads exports · Excel sheets · real-estate CRM dumps · marketing-agency
CSVs · hand-made spreadsheets — all with different column names and layouts — mapped into
one canonical CRM structure by Google **Gemini**, with deterministic server-side validation.

**🔗 Live app:** https://groweasy-csv-importer-one.vercel.app
&nbsp;·&nbsp; **API:** https://groweasy-csv-importer-backend-production.up.railway.app

_Position applied for: **Software Developer — Intern & Full-Time**_

</div>

---

> The challenge is **not** parsing CSV. It's letting users upload CSVs with **different
> column names, layouts, and structures**, and accurately mapping + extracting the required
> CRM fields using AI.

---

## ✨ Features

**Flow:** `Upload → Preview (no AI) → Confirm → AI extraction → Result`

| Step | What happens |
|------|--------------|
| **1 · Upload** | Drag & drop **and** file picker, with `.csv` type + 5 MB size validation. |
| **2 · Preview** | CSV parsed **in the browser** and shown in a responsive, **virtualized** table with **sticky headers** and horizontal/vertical scroll. **No AI runs yet.** |
| **3 · Confirm** | The backend is called **only** after the user explicitly confirms. |
| **4 · Result** | AI-extracted CRM records in a second table + **total imported / skipped** stat cards, per-row skip reasons, and a **one-click CSV export**. |

### AI extraction (backend)
- Accepts **any** CSV — **column names are never assumed**.
- Sends records to Gemini **in batches** with **retry + exponential backoff**.
- Enforces every CRM rule **server-side** (not just via the prompt), so output is valid
  regardless of model drift:
  - `crm_status` coerced to one of the 4 allowed values, else blank.
  - `data_source` coerced to one of the 5 allowed values, else blank.
  - `created_at` kept only if `new Date(created_at)` can parse it.
  - **First** email/mobile is primary; extra emails/phones (and any leftover useful info)
    are appended to `crm_note`.
  - Real newlines escaped to `\n` so every record stays a single valid CSV row.
  - **Records with neither email nor mobile are skipped** and counted with a reason.
- Returns structured JSON: `{ records, totalImported, totalSkipped, skipped }`.

### Bonus points implemented
✅ Drag & drop &nbsp;·&nbsp; ✅ Progress indicator during AI &nbsp;·&nbsp;
✅ **Streaming / incremental parsing (SSE)** &nbsp;·&nbsp; ✅ Retry for failed AI batches
&nbsp;·&nbsp; ✅ **Virtualized table** &nbsp;·&nbsp; ✅ **Dark mode** &nbsp;·&nbsp;
✅ Loading & error states &nbsp;·&nbsp; ✅ Unit tests &nbsp;·&nbsp; ✅ Docker + compose
&nbsp;·&nbsp; ✅ Deployed (Vercel + Railway) &nbsp;·&nbsp; ✅ This README

---

## 🧱 Tech stack

| Layer | Tech |
|-------|------|
| Frontend | **Next.js 14** (App Router), TypeScript, Tailwind CSS, TanStack Table + Virtual, next-themes, PapaParse |
| Backend | **Node.js + Express**, TypeScript, Zod, csv-parse, Multer |
| AI | **Google Gemini** (`@google/generative-ai`) |
| Tests | Vitest |
| Infra | Docker, docker-compose, Vercel, Railway |

The project is **stateless** — no database required.

---

## 📁 Project structure

```
groweasy-csv-importer/
├── backend/
│   └── src/
│       ├── index.ts                     # Express app, CORS, global error middleware
│       ├── routes/import.ts             # POST /api/import  +  /api/import/stream (SSE)
│       ├── services/csvParser.ts        # tolerant CSV → raw records (headers not assumed)
│       ├── services/geminiClient.ts     # Gemini wrapper (JSON mode, temperature 0)
│       ├── services/extractor.ts        # batching + retry/backoff + progress
│       ├── prompts/extractionPrompt.ts  # ⭐ the extraction prompt (core deliverable)
│       └── lib/{crmSchema,validate}.ts  # schema, enums, deterministic rule enforcement
├── frontend/
│   └── src/
│       ├── app/page.tsx                 # 4-step flow + state machine
│       ├── components/                  # DropZone, DataTable, ImportSummary, ProgressBar…
│       └── lib/{csv,api,exportCsv,types}.ts
├── docker-compose.yml
└── README.md
```

---

## 🚀 Getting started

### Prerequisites
- Node.js **18+** and npm
- A **Gemini API key** — [Google AI Studio](https://aistudio.google.com/apikey)

### 1 · Backend
```bash
cd backend
cp .env.example .env          # then set GEMINI_API_KEY
npm install
npm run dev                   # → http://localhost:4000
```

### 2 · Frontend
```bash
cd frontend
cp .env.example .env.local    # NEXT_PUBLIC_API_URL=http://localhost:4000
npm install
npm run dev                   # → http://localhost:3000
```

Open http://localhost:3000 and upload a CSV. Two sample files live in `backend/samples/`
(a clean GrowEasy export and a deliberately **messy** Facebook-style export with renamed
columns, multiple emails/phones, and a contact-less row).

### Run with Docker
```bash
export GEMINI_API_KEY=your_key
docker-compose up --build
# frontend → http://localhost:3000   ·   backend → http://localhost:4000
```

---

## 🔌 API reference

### `POST /api/import`
Accepts any of:
- `multipart/form-data` with a `file` field (raw CSV), **or**
- `application/json` `{ "rows": [ { ...arbitrary columns... } ] }`, **or**
- `application/json` `{ "csv": "raw,csv,text\n..." }`

Response:
```json
{
  "records": [ { "created_at": "...", "name": "...", "email": "...", "...": "..." } ],
  "totalImported": 4,
  "totalSkipped": 1,
  "skipped": [
    { "rowIndex": 3, "reason": "No email and no mobile number", "raw": { "...": "..." } }
  ]
}
```

### `POST /api/import/stream`
Same input, streams progress over **Server-Sent Events** (used by the UI):
```
data: {"type":"progress","processedRows":20,"totalRows":100,"processedBatches":1,"totalBatches":5}
data: {"type":"done","result":{ ...ImportResult... }}
```

### `GET /health`
Liveness probe → `{ "status": "ok" }`.

### CRM fields (15)
`created_at, name, email, country_code, mobile_without_country_code, company, city,
state, country, lead_owner, crm_status, crm_note, data_source, possession_time, description`

- `crm_status` ∈ `GOOD_LEAD_FOLLOW_UP · DID_NOT_CONNECT · BAD_LEAD · SALE_DONE`
- `data_source` ∈ `leads_on_demand · meridian_tower · eden_park · varah_swamy · sarjapur_plots`

---

## 🛡️ Error handling

Error handling is layered so a bad file, a flaky model call, or an unreachable backend never
leaves the user stuck or the server crashed.

### Frontend
| Situation | Behaviour |
|-----------|-----------|
| Wrong file type / > 5 MB | Blocked in the drop zone with an inline message — no request is made. |
| Empty / unparseable CSV | PapaParse errors are caught and shown as a friendly banner. |
| Backend down / network error | The import call fails gracefully, the user is returned to **Preview**, and a dismissible error banner explains what happened so they can **retry**. |
| Slow AI processing | A live **progress bar + spinner** (fed by SSE) keeps the user informed. |
| Aborted / navigated away | The in-flight request is cancelled via `AbortController`; abort errors are ignored, not surfaced as failures. |
| Empty result | A clear empty-state explains that every row lacked an email and a mobile. |

### Backend
| Layer | Behaviour |
|-------|-----------|
| Input validation | Missing/empty body → **400** with a helpful message; upload size capped by Multer (5 MB). |
| Malformed AI output | Model responses are tolerantly parsed (strips fences/prose, extracts the JSON array); Zod-validated per record — a bad object becomes a **skip**, not a crash. |
| Failed AI batch | Retried with **exponential backoff** (`MAX_RETRIES`); if it still fails, only that batch's rows are skipped (with the reason recorded) — the rest of the import still succeeds. |
| Per-record rule failures | Handled deterministically in `lib/validate.ts` (enum coercion, date validation, skip rule) — invalid data is normalized or skipped and **counted**, never dropped silently. |
| Unexpected errors | A centralized Express error middleware catches everything (including async rejections via an `asyncHandler` wrapper) and returns a clean `{ error }` JSON with a **500** instead of leaking a stack trace. |
| CORS | Configurable allow-list via `FRONTEND_ORIGIN`. |

**Design principle:** *degrade, don't fail.* One bad row or one bad batch never fails the
whole import — it's isolated, reported in `skipped`, and reflected in the counts.

---

## 🧪 Tests

```bash
cd backend  && npm test     # 19 tests: CSV parsing, rule enforcement, batching + retry
cd frontend && npm test     # client CSV parsing
```

Backend tests cover: header-agnostic parsing, quoted/embedded-newline/ragged rows, enum
coercion, `new Date()` validation, the skip rule, retry-then-skip on a failing batch, and
progress emission.

---

## ⚙️ Configuration

**Backend** (`backend/.env`)

| Var | Default | Purpose |
|-----|---------|---------|
| `GEMINI_API_KEY` | — | **Required.** Google AI Studio key. |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Model id. |
| `PORT` | `4000` | Server port. |
| `FRONTEND_ORIGIN` | _(blank = allow all)_ | Comma-separated CORS allow-list. |
| `BATCH_SIZE` | `20` | Records per AI batch. |
| `MAX_RETRIES` | `2` | Retries per failed batch. |

**Frontend** (`frontend/.env.local`)

| Var | Default | Purpose |
|-----|---------|---------|
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000` | Base URL of the backend. |

---

## 🌐 Deployment

| Service | Platform | URL |
|---------|----------|-----|
| **Frontend** | Vercel (root `frontend/`, `NEXT_PUBLIC_API_URL` → backend) | https://groweasy-csv-importer-one.vercel.app |
| **Backend** | Railway (root `backend/`, `GEMINI_API_KEY` set) | https://groweasy-csv-importer-backend-production.up.railway.app |

> CORS is intentionally open on the backend (a public, stateless demo API with no
> cookies/credentials). To lock it to one origin, set `FRONTEND_ORIGIN` to the frontend URL.

---

## 🧠 How the AI mapping works

1. **`csvParser`** turns the upload into raw record objects, keeping whatever headers exist
   (blank headers are named, duplicates de-duped — no data is lost).
2. **`extractor`** splits records into batches and calls Gemini with a carefully engineered
   prompt (`prompts/extractionPrompt.ts`) describing the CRM schema, the mapping rules, the
   allowed enums, and a few-shot example — with `responseMimeType: application/json` and
   `temperature: 0` for deterministic, parseable output.
3. **`validate`** deterministically re-enforces every rule on the model output and applies
   the skip rule, so the final result is guaranteed valid.
