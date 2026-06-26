"""QA-SQL Studio — FastAPI app factory.

Run locally:
    uvicorn app.main:app --reload --port 8500

This is the scaffold. Routers are registered below; their handlers are stubs
that describe the intended contract (see each module). The real implementations
wrap the `qasql` SDK (QASQLEngine) — see ../README.md roadmap.
"""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import __version__
from app.config import settings
from app.routers import projects, schema, query


def create_app() -> FastAPI:
    app = FastAPI(
        title="QA-SQL Studio",
        version=__version__,
        description="Local-first NL-to-SQL workbench (scaffold).",
    )

    # Local web app: the Vite dev server (default :5173) calls this API.
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/api/health", tags=["meta"])
    def health() -> dict:
        return {"status": "ok", "version": __version__, "tier": settings.tier}

    app.include_router(projects.router)
    app.include_router(schema.router)
    app.include_router(query.router)

    return app


app = create_app()
