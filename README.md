# QA-SQL Studio

A **local-first NL-to-SQL workbench**. Connect your own database and a language
model, browse the schema in a DataGrip-style UI, and ask questions in natural
language: QA-SQL writes the SQL for you to review and run. The database
connection always stays on your machine.

> **Status: scaffold.** The frontend works end to end against a built-in mock
> backend (a small Chinook-style music store). The FastAPI backend serves
> `/api/health`; every other endpoint is a stub that answers
> `501 Not implemented (scaffold)`. See [Current limitations](#current-limitations).

## Contents

1. [What it is](#what-it-is)
2. [Requirements and install](#requirements-and-install)
3. [Running it](#running-it)
4. [Configuration](#configuration)
5. [Using it](#using-it)
6. [Testing, lint and build](#testing-lint-and-build)
7. [Project structure](#project-structure)
8. [Current limitations](#current-limitations)
9. [Troubleshooting](#troubleshooting)

---

## What it is

**Main features (UI)**

- **Chat** (`/chat`): pick a database, ask a question in plain language, get
  generated SQL to review, edit and run. Sessions are kept in a side list.
- **Databases** (`/databases`): create a project = a database connection
  (SQLite file path or PostgreSQL URI) + a language model choice:
  - *Local (Ollama)* — base URL + model,
  - *Commercial* — Claude, OpenAI or Gemini with an API key,
  - *Personal LM* — a self-hosted OpenAI-compatible endpoint,
  - plus an optional instruction prompt (SQL dialect, naming, business rules).
- **Workbench** (`/databases/:projectId`): schema tree (tables, views, indexes,
  functions), table detail (columns, keys, indexes, sample rows), a query
  console and a results grid.
- **Settings** (`/settings`): general, language model, connections, appearance
  (light/dark theme) and subscription.
- **Analysis** (`/analysis`): placeholder, "coming soon".

**Product shape**

- **Free / local tier** — runs entirely on the user's machine, with a local LLM
  (Ollama). Data never leaves the machine.
- **Paid / subscription tier (planned, hybrid)** — same app, but LLM calls go to
  a hosted, credit-metered Claude proxy. Only the schema and the question are
  sent out, never row data. Not wired yet.

**Stack**

| Part | Technology |
|---|---|
| Backend | Python, FastAPI + Uvicorn, pydantic-settings, the `qasql` SDK |
| Frontend | React 18 + Vite 5 + TypeScript, Tailwind CSS 4, shadcn/ui, React Router |
| Databases (v1) | SQLite and PostgreSQL (`psycopg2-binary`) |

---

## Requirements and install

**Requirements**

- **Python 3.10+** (ruff targets `py310`; checked with 3.11 and 3.13)
- **Node.js and npm** (checked with Node 24; the exact minimum version is not
  stated in the project)
- Optional: [Ollama](https://ollama.com) for the local LLM tier (default
  `http://localhost:11434`, model `llama3.2`)

**Install**

```bash
git clone https://github.com/Chansokheang/qasql-studio.git
cd qasql-studio

# Backend
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt    # app only
# or, to also get pytest, httpx and ruff:
pip install -r requirements-dev.txt

# Frontend
cd ../frontend
npm install                        # or `npm ci` to install exactly from package-lock.json
```

`requirements.txt` pulls `qasql>=1.0.4` from PyPI. To work on the SDK side by
side, install it from a sibling checkout instead: `pip install -e ../../qasql-sdk`.

---

## Running it

### Development

Run the two parts in separate terminals.

```bash
# Terminal 1 — backend API on http://127.0.0.1:8500
cd backend
uvicorn app.main:app --reload --port 8500
```

```bash
# Terminal 2 — frontend on http://localhost:5173
cd frontend
npm run dev
```

Open <http://localhost:5173>. By default the frontend uses its **mock data**, so
the UI works even without the backend. Check the backend with:

```bash
curl http://127.0.0.1:8500/api/health
# {"status":"ok","version":"0.0.1","tier":"local"}
```

Interactive API docs (FastAPI): <http://127.0.0.1:8500/docs>.

### Production

There is no production setup in the project yet (no Dockerfile, no deploy
config). What exists:

```bash
# Frontend: type-check + production build into frontend/dist/
cd frontend
npm run build
npm run preview       # serve the built files locally to check them

# Backend: run Uvicorn without auto-reload
cd backend
uvicorn app.main:app --host 127.0.0.1 --port 8500
```

When the frontend is served from another address, add that address to
`STUDIO_CORS_ORIGINS` (see below).

---

## Configuration

Example values only. Never commit real keys: `.env` and `.env.*` are in
`.gitignore` (only `.env.example` is tracked). **No variable is required**;
every one has a default.

### Backend — `backend/app/config.py`

Read from environment variables with the `STUDIO_` prefix, or from a `.env` file
in the folder you start Uvicorn from (normally `backend/`).

| Variable | Default | Used today? | Purpose |
|---|---|---|---|
| `STUDIO_CORS_ORIGINS` | `["http://localhost:5173", "http://127.0.0.1:5173"]` | yes | Browser origins allowed to call the API. A JSON list. |
| `STUDIO_TIER` | `local` | yes (shown in `/api/health`) | `local` or `subscription`. |
| `STUDIO_HOST` | `127.0.0.1` | not yet | Server host setting. Uvicorn's own `--host` flag decides the address. |
| `STUDIO_PORT` | `8500` | not yet | Server port setting. Uvicorn's own `--port` flag decides the port. |
| `STUDIO_OLLAMA_BASE_URL` | `http://localhost:11434` | not yet | Default local LLM (Ollama) address. |
| `STUDIO_LOCAL_LLM_MODEL` | `llama3.2` | not yet | Default local model. |
| `STUDIO_PROXY_URL` | *(empty)* | not yet | Hosted Claude proxy (subscription tier). |
| `STUDIO_PROXY_API_KEY` | *(empty)* | not yet | Key for that proxy. Secret: environment only. |
| `STUDIO_DATA_DIR` | `./studio_data` | not yet | Where Studio will keep project metadata and engine output (git-ignored). |

Example `backend/.env` (no example file ships for the backend):

```dotenv
STUDIO_TIER=local
STUDIO_CORS_ORIGINS=["http://localhost:5173","http://127.0.0.1:5173"]
STUDIO_OLLAMA_BASE_URL=http://localhost:11434
STUDIO_LOCAL_LLM_MODEL=llama3.2
```

### Frontend — `frontend/.env`

Copy `frontend/.env.example` to `frontend/.env`. Vite reads it when it starts,
so restart `npm run dev` after a change.

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_BASE` | `http://127.0.0.1:8500/api` | Base URL of the backend API. |
| `VITE_USE_MOCK` | `true` | Any value except `false` uses the built-in mock data. Set `false` to call the backend. |

### Other config files

| File | What it sets |
|---|---|
| `frontend/vite.config.ts` | Dev server port `5173`, `@` → `src/` alias, React and Tailwind plugins |
| `frontend/vitest.config.ts` | Unit tests: Node environment, `src/**/*.test.{ts,tsx}` |
| `frontend/eslint.config.js` | Lint rules |
| `frontend/components.json` | shadcn/ui settings |
| `frontend/tsconfig*.json` | TypeScript settings |
| `backend/pytest.ini` | Tests in `tests/`, imports from `backend/` |
| `backend/ruff.toml` | Lint: Python 3.10 target, line length 100 |

---

## Using it

### 1. Try the UI with mock data (no backend, no database)

```bash
cd frontend && npm install && npm run dev
```

Open <http://localhost:5173>. A sample project, **Chinook (sample)**, is ready.
In **Chat**, ask for example *"Top artists by number of albums"*: you get
generated SQL, can edit it and run it to see the result grid.

### 2. Connect a database

Go to **Databases → Create a project** and fill in:

- **Project name** — e.g. `Shop`
- **Database type** — SQLite or PostgreSQL
- **SQLite file path** — e.g. `/path/to/database.sqlite`, or
  **Connection URI** — e.g. `postgresql://user:password@localhost:5432/dbname`
- **Language model** — Local (Ollama), Commercial or Personal LM
- **Instruction prompt** (optional)

Then open the project to browse its schema in the Workbench, or pick it in Chat.

> With the real backend (`VITE_USE_MOCK=false`) this step fails today: the
> project endpoints still answer `501`. See [Current limitations](#current-limitations).

### 3. The API

All routes are under `/api` (see <http://127.0.0.1:8500/docs>):

| Method | Path | Status |
|---|---|---|
| `GET` | `/api/health` | works |
| `POST` | `/api/projects` | stub (501) |
| `GET` | `/api/projects`, `/api/projects/{id}` | stub (501) |
| `POST` | `/api/projects/{id}/setup` | stub (501) |
| `GET` | `/api/projects/{id}/tree` | stub (501) |
| `GET` | `/api/projects/{id}/tables/{table}` | stub (501) |
| `GET` | `/api/projects/{id}/tables/{table}/rows?limit=50&offset=0` | stub (501) |
| `POST` | `/api/projects/{id}/query` — body `{"question": "...", "hint": null}` | stub (501) |
| `POST` | `/api/projects/{id}/execute` — body `{"sql": "SELECT 1", "limit": 200}` | stub (501) |

Example request body for creating a project:

```bash
curl -X POST http://127.0.0.1:8500/api/projects \
  -H "Content-Type: application/json" \
  -d '{"name": "Shop", "db_type": "sqlite", "db_uri": "/path/to/shop.db", "llm_provider": "ollama"}'
# today: {"detail":"Not implemented (scaffold)"}
```

`db_type` is `sqlite` or `postgresql`; `llm_provider` is `ollama` (default),
`commercial` or `personal`. Optional fields: `llm_model`, `llm_base_url`,
`llm_api_key`, `llm_vendor` (`claude` | `openai` | `gemini`),
`instruction_prompt`.

---

## Testing, lint and build

### Backend (from `backend/`, after `pip install -r requirements-dev.txt`)

```bash
pytest           # unit tests (tests/)
ruff check .     # lint
```

### Frontend (from `frontend/`)

```bash
npm test             # vitest run — unit tests, once
npm run test:watch   # vitest in watch mode
npm run lint         # eslint .
npm run build        # tsc -b (type check) + vite build
```

Last run of these commands on this version (commit `6196daa`):

| Command | Result |
|---|---|
| `pytest` | 19 passed, 3 skipped |
| `ruff check .` | All checks passed |
| `npm test` | 5 files, 20 passed, 1 skipped |
| `npm run lint` | no problems |
| `npm run build` | built (a warning that one chunk is over 500 kB) |

Skipped tests describe known gaps that are not fixed yet (see the `skip`
reasons in `backend/tests/test_app.py`).

---

## Project structure

```
qasql-studio/
├── backend/                 FastAPI app (local server) wrapping the qasql SDK
│   ├── app/
│   │   ├── main.py          App factory, CORS, /api/health, router registration
│   │   ├── config.py        Settings (STUDIO_* variables)
│   │   └── routers/
│   │       ├── projects.py  Create / list / get / set up projects (stubs)
│   │       ├── schema.py    Schema tree, table detail, table rows (stubs)
│   │       └── query.py     NL→SQL and execute (stubs)
│   ├── tests/               pytest tests
│   ├── requirements.txt     App dependencies
│   ├── requirements-dev.txt + pytest, httpx, ruff
│   ├── pytest.ini
│   └── ruff.toml
├── frontend/                React + Vite + TypeScript UI
│   ├── src/
│   │   ├── api/             client.ts (real backend or mock), mock.ts (sample data), tests
│   │   ├── pages/           ChatPage, ProjectsHome, Workbench, Analysis, Settings
│   │   ├── components/      Sidebar, schema/table views, results grid, ui/ (shadcn)
│   │   ├── layouts/         AppLayout
│   │   └── types.ts         API types (mirror the backend)
│   ├── .env.example
│   └── package.json
└── README.md
```

---

## Current limitations

- **Backend endpoints are stubs.** Only `/api/health` works; the project,
  schema, query and execute routes answer `501`. Use the frontend's mock mode
  until they are implemented.
- **No chat routes in the backend.** The frontend calls `/api/chat/...`, which
  the backend does not have yet. Chat works only in mock mode.
- **Indexes, views and functions** are not extracted by the SDK yet
  (`qasql-sdk/qasql/database.py` covers tables, columns, types, keys, row counts,
  sample rows and distinct values). Planned: `get_indexes()`, `get_views()`,
  `get_functions()` in the connectors (SQLite: `PRAGMA index_list` /
  `index_info`, `sqlite_master WHERE type='view'`; Postgres: `pg_indexes`,
  `information_schema.views`, `information_schema.routines`).
- **Subscription tier** settings exist but are not wired. The design seam is the
  SDK's provider factory (`qasql.llm.create_llm_client`): switching from
  `ollama` to the hosted Claude proxy changes nothing else in the data path.
- Several backend settings (`STUDIO_HOST`, `STUDIO_PORT`, Ollama, proxy,
  data dir) are defined but not read by any code yet.

---

## Troubleshooting

| Problem | What to check |
|---|---|
| "Can't reach the server. Check that it is running and try again." | `VITE_USE_MOCK=false` but the backend isn't running, or `VITE_API_BASE` points to the wrong address. Start Uvicorn, or set `VITE_USE_MOCK=true`. |
| Every action fails with "Not implemented (scaffold)" | Expected with the real backend today. Use mock mode. |
| CORS error in the browser console | The page's address isn't in `STUDIO_CORS_ORIGINS`. Add it (JSON list) and restart the backend. |
| `.env` change has no effect | Restart `npm run dev` (frontend) or Uvicorn (backend). The backend reads `.env` from the folder it is started in. |
| `ModuleNotFoundError: app` when running pytest | Run `pytest` from `backend/` (where `pytest.ini` is). |
