"""Tests for trash/restore/detach/delete endpoints."""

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


def _create(client, name="X"):
    return client.post("/api/projects", json={"name": name, "type": "narrative"})


def test_trash_and_restore(client):
    uuid = _create(client).json()["uuid"]

    r = client.post(f"/api/projects/{uuid}/trash")
    assert r.status_code == 200
    assert r.json()["status"] == "trashed"

    # Not in the active list, but in the trash list.
    assert client.get("/api/projects").json() == []
    trash_entries = client.get("/api/trash").json()
    assert len(trash_entries) == 1
    assert trash_entries[0]["uuid"] == uuid

    r = client.post(f"/api/projects/{uuid}/restore")
    assert r.status_code == 200
    assert r.json()["status"] == "active"
    assert len(client.get("/api/projects").json()) == 1
    assert client.get("/api/trash").json() == []


def test_trash_404(client):
    r = client.post("/api/projects/does-not-exist/trash")
    assert r.status_code == 404


def test_restore_404(client):
    r = client.post("/api/projects/does-not-exist/restore")
    assert r.status_code == 404


def test_detach(client):
    uuid = _create(client).json()["uuid"]
    r = client.post(f"/api/projects/{uuid}/detach")
    assert r.status_code == 200
    assert r.json()["status"] == "detached"
    assert client.get("/api/projects").json() == []
    # Not in trash either.
    assert client.get("/api/trash").json() == []


def test_permanent_delete_requires_confirmation(client):
    uuid = _create(client).json()["uuid"]
    client.post(f"/api/projects/{uuid}/trash")

    r = client.request("DELETE", f"/api/projects/{uuid}", json={"confirm": False})
    assert r.status_code == 400

    r = client.request("DELETE", f"/api/projects/{uuid}", json={"confirm": True})
    assert r.status_code == 200
    assert client.get("/api/trash").json() == []


def test_permanent_delete_requires_trashed(client):
    uuid = _create(client).json()["uuid"]
    r = client.request("DELETE", f"/api/projects/{uuid}", json={"confirm": True})
    assert r.status_code == 404


def test_permanent_delete_404(client):
    r = client.request("DELETE", "/api/projects/does-not-exist", json={"confirm": True})
    assert r.status_code == 404