"""Project endpoints — create a project and connect a database.

A "project" is a saved database connection + LLM choice. For the local tier we
persist these in a small local SQLite store (see app/store.py, planned).

Contract (stub — handlers raise NotImplementedError until M1):
    POST /api/projects            create project (name + db connection + llm)
    GET  /api/projects            list projects
    GET  /api/projects/{id}       get one project
    POST /api/projects/{id}/setup extract schema (wraps QASQLEngine.setup())
"""

from __future__ import annotations

from typing import Literal, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter(prefix="/api/projects", tags=["projects"])


class ProjectCreate(BaseModel):
    name: str
    db_type: Literal["sqlite", "postgresql"]
    # sqlite: path; postgresql: standard connection URI
    db_uri: str
    # ollama = local; commercial = hosted vendor API (Claude/OpenAI/...);
    # personal = self-hosted OpenAI-compatible endpoint (e.g. vLLM).
    llm_provider: Literal["ollama", "commercial", "personal"] = "ollama"
    llm_model: Optional[str] = None
    llm_base_url: Optional[str] = None  # ollama / personal endpoint
    llm_api_key: Optional[str] = None  # commercial / personal
    llm_vendor: Optional[str] = None  # commercial: claude | openai | gemini
    instruction_prompt: Optional[str] = None  # system/instruction prompt


class Project(BaseModel):
    id: int
    name: str
    db_type: str
    is_setup_complete: bool = False
    tables_count: int = 0


@router.post("", response_model=Project)
def create_project(body: ProjectCreate) -> Project:
    # TODO(M1): persist via store.py; validate the connection with the SDK
    # DatabaseConnector before saving.
    raise HTTPException(status_code=501, detail="Not implemented (scaffold)")


@router.get("")
def list_projects() -> list[Project]:
    raise HTTPException(status_code=501, detail="Not implemented (scaffold)")


@router.get("/{project_id}", response_model=Project)
def get_project(project_id: int) -> Project:
    raise HTTPException(status_code=501, detail="Not implemented (scaffold)")


@router.post("/{project_id}/setup")
def setup_project(project_id: int) -> dict:
    # TODO(M1): engine = QASQLEngine(db_uri=..., llm_provider=...) ; engine.setup()
    raise HTTPException(status_code=501, detail="Not implemented (scaffold)")
