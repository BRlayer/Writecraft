"""Tests for the sessions endpoints."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from main import app


@pytest.fixture
def client(monkeypatch, tmp_path):
    projects_root = tmp_path / "projects"
    projects_root.mkdir()
    monkeypatch.setenv("WRITECRAFT_PROJECTS_ROOT", str(projects_root))

    db = tmp_path / "test.db"
    monkeypatch.setattr("backend.database.connection.DEFAULT_DB_PATH", db)

    with TestClient(app) as c:
        yield c


def _setup(client):
    pid = client.post(
        "/api/projects", json={"name": "P", "type": "narrative"}
    ).json()["uuid"]
    did = client.post(
        f"/api/projects/{pid}/documents",
        json={"title": "Doc", "content": "hello world"},
    ).json()["uuid"]
    return pid, did


def test_start_session(client):
    pid, did = _setup(client)
    r = client.post(
        "/api/sessions/start",
        json={"project_uuid": pid, "document_uuid": did},
    )
    assert r.status_code == 201
    data = r.json()
    assert data["id"] > 0
    assert data["ended_at"] is None


def test_start_session_unknown_doc(client):
    r = client.post(
        "/api/sessions/start",
        json={"project_uuid": "x", "document_uuid": "y"},
    )
    assert r.status_code == 404


def test_heartbeat(client):
    pid, did = _setup(client)
    sid = client.post(
        "/api/sessions/start",
        json={"project_uuid": pid, "document_uuid": did},
    ).json()["id"]
    r = client.post(f"/api/sessions/{sid}/heartbeat")
    assert r.status_code == 200
    assert r.json()["active_seconds"] >= 0


def test_end_session(client):
    pid, did = _setup(client)
    sid = client.post(
        "/api/sessions/start",
        json={"project_uuid": pid, "document_uuid": did},
    ).json()["id"]
    r = client.post(f"/api/sessions/{sid}/end")
    assert r.status_code == 200
    data = r.json()
    assert data["ended_at"] is not None


def test_put_heartbeats_active_session(client):
    pid, did = _setup(client)
    sid = client.post(
        "/api/sessions/start",
        json={"project_uuid": pid, "document_uuid": did},
    ).json()["id"]

    # Save the document via PUT; should heartbeat the session.
    client.put(
        f"/api/projects/{pid}/documents/{did}",
        json={"content": "hello world updated"},
    )

    r = client.post(f"/api/sessions/{sid}/end")
    assert r.status_code == 200
    assert r.json()["words_after"] > 0