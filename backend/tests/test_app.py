"""Tests for the backend scaffold: health, the stub contract, input checks, settings.

Skipped tests describe behaviour today's code doesn't have yet; each names the QA
finding (F...) in docs/bots/agent-mx8jemfngtn/report.md. Un-skip once it's fixed.
"""

import pytest

from app import __version__
from app.config import Settings, settings

VALID_PROJECT = {
    "name": "Shop",
    "db_type": "sqlite",
    "db_uri": "/tmp/shop.db",
}


def test_health_reports_ok_version_and_tier(client):
    res = client.get("/api/health")

    assert res.status_code == 200
    assert res.json() == {"status": "ok", "version": __version__, "tier": settings.tier}


@pytest.mark.parametrize(
    ("method", "path", "body"),
    [
        ("post", "/api/projects", VALID_PROJECT),
        ("get", "/api/projects", None),
        ("get", "/api/projects/1", None),
        ("post", "/api/projects/1/setup", None),
        ("get", "/api/projects/1/tree", None),
        ("get", "/api/projects/1/tables/artists", None),
        ("get", "/api/projects/1/tables/artists/rows", None),
        ("post", "/api/projects/1/query", {"question": "How many artists?"}),
        ("post", "/api/projects/1/execute", {"sql": "SELECT 1"}),
    ],
)
def test_scaffold_endpoints_answer_not_implemented(client, method, path, body):
    res = client.request(method.upper(), path, json=body)

    assert res.status_code == 501
    assert res.json() == {"detail": "Not implemented (scaffold)"}


def test_create_project_rejects_an_unknown_database_type(client):
    res = client.post("/api/projects", json={**VALID_PROJECT, "db_type": "mysql"})

    assert res.status_code == 422


@pytest.mark.parametrize("missing", ["name", "db_type", "db_uri"])
def test_create_project_requires_its_fields(client, missing):
    body = {k: v for k, v in VALID_PROJECT.items() if k != missing}

    res = client.post("/api/projects", json=body)

    assert res.status_code == 422


def test_query_requires_a_question(client):
    res = client.post("/api/projects/1/query", json={})

    assert res.status_code == 422


def test_project_id_must_be_a_number(client):
    res = client.get("/api/projects/abc")

    assert res.status_code == 422


def test_cors_allows_the_configured_frontend_origin(client):
    origin = settings.cors_origins[0]

    res = client.options(
        "/api/health",
        headers={"Origin": origin, "Access-Control-Request-Method": "GET"},
    )

    assert res.status_code == 200
    assert res.headers["access-control-allow-origin"] == origin


def test_settings_defaults_are_local_first(monkeypatch):
    for name in ("STUDIO_TIER", "STUDIO_PORT", "STUDIO_CORS_ORIGINS"):
        monkeypatch.delenv(name, raising=False)

    s = Settings(_env_file=None)

    assert s.tier == "local"
    assert s.port == 8500
    assert "http://localhost:5173" in s.cors_origins


def test_cors_origins_can_be_set_from_the_environment(monkeypatch):
    monkeypatch.setenv("STUDIO_CORS_ORIGINS", '["https://studio.example"]')

    s = Settings(_env_file=None)

    assert s.cors_origins == ["https://studio.example"]


@pytest.mark.skip(reason="F12: execute accepts any limit; it should reject 0 or negative values")
def test_execute_rejects_a_negative_limit(client):
    res = client.post("/api/projects/1/execute", json={"sql": "SELECT 1", "limit": -1})

    assert res.status_code == 422


@pytest.mark.skip(reason="F12: table rows accept any limit/offset; they should reject negatives")
def test_table_rows_reject_a_negative_offset(client):
    res = client.get("/api/projects/1/tables/artists/rows?limit=50&offset=-5")

    assert res.status_code == 422


@pytest.mark.skip(reason="F11: the frontend calls /api/chat/... but the backend has no chat routes")
def test_chat_sessions_route_exists(client):
    res = client.get("/api/chat/sessions")

    assert res.status_code != 404
