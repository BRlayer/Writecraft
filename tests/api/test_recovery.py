"""Tests for recovery endpoints."""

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
        json={"title": "Doc", "content": "initial"},
    ).json()["uuid"]
    return pid, did


def test_write_and_read_recovery(client):
    pid, did = _setup(client)
    r = client.post(
        f"/api/projects/{pid}/documents/{did}/recovery",
        json={"content": "unsaved changes"},
    )
    assert r.status_code == 204

    r = client.get(f"/api/projects/{pid}/documents/{did}/recovery")
    assert r.status_code == 200
    assert r.json()["content"] == "unsaved changes"


def test_read_missing_recovery(client):
    pid, did = _setup(client)
    r = client.get(f"/api/projects/{pid}/documents/{did}/recovery")
    assert r.status_code == 404


def test_delete_recovery(client):
    pid, did = _setup(client)
    client.post(
        f"/api/projects/{pid}/documents/{did}/recovery",
        json={"content": "x"},
    )
    r = client.delete(f"/api/projects/{pid}/documents/{did}/recovery")
    assert r.status_code == 204

    r = client.get(f"/api/projects/{pid}/documents/{did}/recovery")
    assert r.status_code == 404


def test_list_project_recovery(client):
    pid, did = _setup(client)
    client.post(
        f"/api/projects/{pid}/documents/{did}/recovery",
        json={"content": "x"},
    )
    r = client.get(f"/api/projects/{pid}/recovery")
    assert r.status_code == 200
    entries = r.json()
    assert len(entries) == 1
    assert entries[0]["doc_uuid"] == did
    assert entries[0]["doc_path"] == "Documents/Doc.md"