"""NL-to-SQL endpoints — the query box and result grid.

Wraps QASQLEngine.query() (generate SQL) and execute_sql() (run it). In the
local tier the engine uses Ollama; in the subscription tier the LLM provider is
swapped to the hosted Claude proxy — the rest of this path is identical.

Contract (stub):
    POST /api/projects/{id}/query     NL question -> generated SQL (+ candidates)
    POST /api/projects/{id}/execute   run SQL -> rows + columns
"""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter(prefix="/api/projects", tags=["query"])


class QueryRequest(BaseModel):
    question: str
    hint: Optional[str] = None


class ExecuteRequest(BaseModel):
    sql: str
    limit: int = 200


@router.post("/{project_id}/query")
def generate_sql(project_id: int, body: QueryRequest) -> dict:
    # TODO(M3): result = engine.query(body.question, hint=body.hint); return result.to_dict()
    raise HTTPException(status_code=501, detail="Not implemented (scaffold)")


@router.post("/{project_id}/execute")
def execute_sql(project_id: int, body: ExecuteRequest) -> dict:
    # TODO(M1): rows, columns = engine.execute_sql(body.sql); return {"rows": ..., "columns": ...}
    raise HTTPException(status_code=501, detail="Not implemented (scaffold)")
