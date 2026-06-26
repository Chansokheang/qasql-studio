# QA-SQL Studio — frontend

React + Vite + TypeScript. DataGrip-style schema browser + NL→SQL workbench.

## Run

```bash
npm install
npm run dev          # http://localhost:5173
```

By default the app runs against an **in-memory mock backend** (sample Chinook
database) so you can use the UI before the real backend exists. To point it at
the FastAPI backend instead, copy `.env.example` to `.env` and set:

```
VITE_USE_MOCK=false
VITE_API_BASE=http://127.0.0.1:8500/api
```

The backend (when running) already allows CORS from the Vite dev server.

```bash
npm run build        # type-check (tsc -b) + production build to dist/
npm run preview      # serve the production build
```

## Views

1. **Onboarding (`/`)** — `src/pages/Onboarding.tsx`
   - Create project → connect database (SQLite path | Postgres URI) → choose LLM
     (Local Ollama | Subscription/Claude). Calls `createProject` + `setupProject`,
     then routes to the workbench. Lists recent projects.

2. **Workbench (`/projects/:id`)** — `src/pages/Workbench.tsx`, DataGrip-style:
   - **Left sidebar** (`components/SchemaTree.tsx`): collapsible groups for
     Tables / Views / Functions from `GET /projects/{id}/tree`.
   - **Right pane, top** (`components/TableDetail.tsx`): a table's columns
     (type, nullable, PK/FK, references) and indexes, plus a **Data** tab with
     sample rows.
   - **Right pane, bottom** (`components/QueryPanel.tsx`): NL→SQL box →
     `POST /query` (generated SQL + confidence + candidate count + editable SQL),
     then **Run** → `POST /execute` → results grid.

## Structure

```
src/
├── api/
│   ├── client.ts     typed API client (real backend OR mock, via VITE_USE_MOCK)
│   └── mock.ts       in-memory sample data (Chinook subset)
├── pages/            Onboarding, Workbench
├── components/       SchemaTree, TableDetail, QueryPanel, ResultsGrid
├── types.ts          API contract types (mirror backend)
└── index.css         DataGrip-style dark theme
```

When the backend lands, the only change needed is `VITE_USE_MOCK=false` — the
client already targets the documented endpoints.
