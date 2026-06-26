# QA-SQL Studio

A **local-first NL-to-SQL workbench**. Clone it, connect your own database and a
local LLM, and explore your schema in a DataGrip-style UI while asking questions
in natural language. A future hosted tier lets subscribers use our SDK with
Claude credits instead of running an LLM locally.

> Status: **scaffold**. This folder is the starting point for the product. See
> the roadmap below for what is built vs. planned.

---

## Product shape

- **Free / local tier** — runs entirely on the user's machine. The app connects
  to the user's database **locally** (data never leaves the machine) and uses a
  **local LLM** (Ollama). Only the user's hardware is involved.
- **Paid / subscription tier (planned, hybrid)** — same app, but the LLM calls
  are routed to our hosted, credit-metered **Claude** proxy. Only the schema and
  the natural-language question are sent out — **never row data**. The DB
  connection stays local. A fully-hosted SaaS mode can come later behind the
  same seam.

The key design seam: the engine already abstracts the LLM behind a provider
factory (`qasql.llm.create_llm_client`). "Subscription" = swapping the provider
from `ollama` to our hosted Claude proxy. Nothing else in the data path changes.

---

## Architecture

```
qasql-studio/
├── backend/            FastAPI app (local server) — wraps the qasql SDK
│   ├── app/
│   │   ├── main.py         App factory + router registration + health
│   │   ├── config.py       Settings (tier, ports, hosted-proxy URL, secrets)
│   │   ├── projects.py     Create/list/connect projects (local store)
│   │   ├── schema.py        Schema browser endpoints (tables/indexes/views/functions/detail)
│   │   ├── query.py         NL→SQL + execute endpoints (wraps QASQLEngine)
│   │   └── store.py         Lightweight local persistence (SQLite via SQLAlchemy)
│   └── requirements.txt
├── frontend/           React + Vite + TypeScript (DataGrip-style UI)
│   └── README.md           How to scaffold + intended views
└── README.md           (this file)
```

### Backend
- **Framework:** FastAPI + Uvicorn.
- **Engine:** depends on the local `qasql` SDK (`../qasql-sdk`). The backend is a
  thin wrapper that exposes the SDK over HTTP for the frontend.
- **Reuse:** the existing `qasql-api/` already has multi-tenant auth, projects,
  query history, and per-project LLM config. We deliberately start `qasql-studio`
  as a **simpler local server** and lift pieces from `qasql-api` (auth, billing
  seam) when we build the subscription tier, rather than forking the whole thing.

### Frontend
- **Stack:** React + Vite + TypeScript.
- **Layout (DataGrip-style):**
  - **First screen:** create a project → connect a database (SQLite file path or
    Postgres connection) → pick LLM (local Ollama, or subscription/Claude).
  - **Main screen:** left sidebar = a schema tree (tables, indexes, views,
    functions); right pane = table detail (columns, keys, indexes, sample rows)
    and an NL→SQL query box with results grid.

---

## Schema browser — note on the SDK gap

The SDK today extracts **tables, columns, types, PKs, FKs, row counts, sample
rows, distinct values** (`qasql-sdk/qasql/database.py`). It does **not** yet
extract **indexes, views, or functions**, which the sidebar needs. Plan: add
`get_indexes()`, `get_views()`, `get_functions()` to the connectors
(SQLite: `PRAGMA index_list`/`index_info`, `sqlite_master WHERE type='view'`;
Postgres: `pg_indexes`, `information_schema.views`, `information_schema.routines`).
Until then the backend's `schema.py` returns empty lists for those sections.

---

## Roadmap

- [ ] **M1 — Local schema browser:** connect SQLite/Postgres, browse
      tables/columns/keys + sample rows in the React UI.
- [ ] **M2 — Indexes/views/functions:** extend SDK connectors + sidebar tree.
- [ ] **M3 — NL→SQL:** query box → `QASQLEngine.query()` → results grid, with
      local Ollama.
- [ ] **M4 — Subscription seam:** hosted Claude proxy provider + credit metering
      + auth (lift from `qasql-api`).
- [ ] **M5 — Packaging:** one-command run (`docker-compose` and/or a `studio`
      console script), docs.

---

## Running (scaffold)

> Not wired end-to-end yet. Intended flow once M1 lands:

```bash
# Backend
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8500

# Frontend (after scaffolding — see frontend/README.md)
cd frontend
npm install
npm run dev
```

Decisions captured: hybrid subscription (local-first first), local web app shell
(browser + local FastAPI server), React+Vite+TS frontend, SQLite+Postgres for v1
with full schema browsing.
