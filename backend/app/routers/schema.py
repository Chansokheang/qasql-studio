"""Schema browser endpoints — power the DataGrip-style sidebar + detail pane.

The sidebar tree groups objects per project: tables, indexes, views, functions.
The detail pane shows one table's columns, keys, indexes, and sample rows.

SDK note: tables/columns/keys/sample rows come from the SDK today
(qasql.database get_table_schema / get_sample_rows). Indexes/views/functions
require new SDK connector methods (get_indexes/get_views/get_functions) — until
those land (M2) the corresponding endpoints return empty lists.

Contract (stub):
    GET /api/projects/{id}/tree                       sidebar tree
    GET /api/projects/{id}/tables/{table}             table detail (cols/keys/indexes)
    GET /api/projects/{id}/tables/{table}/rows        sample rows (paged)
"""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

router = APIRouter(prefix="/api/projects", tags=["schema"])


@router.get("/{project_id}/tree")
def get_tree(project_id: int) -> dict:
    # TODO(M1/M2): {"tables": [...], "views": [...], "indexes": [...], "functions": [...]}
    raise HTTPException(status_code=501, detail="Not implemented (scaffold)")


@router.get("/{project_id}/tables/{table}")
def get_table_detail(project_id: int, table: str) -> dict:
    # TODO(M1): wrap QASQLEngine.get_schema()[table]
    raise HTTPException(status_code=501, detail="Not implemented (scaffold)")


@router.get("/{project_id}/tables/{table}/rows")
def get_table_rows(project_id: int, table: str, limit: int = 50, offset: int = 0) -> dict:
    # TODO(M1): wrap QASQLEngine.execute_sql("SELECT * FROM ... LIMIT/OFFSET")
    raise HTTPException(status_code=501, detail="Not implemented (scaffold)")
