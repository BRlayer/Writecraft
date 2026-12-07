"""Tests for admin reset endpoints."""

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


def test_reset_gamification_requires_confirmation(client):
    r = client.post("/api/admin/reset-gamification", json={"confirm": "wrong"})
    assert r.status_code == 400


def test_reset_gamification_clears_ip(client):
    # Create a project and complete it to get some IP.
    pid = client.post(
        "/api/projects", json={"name": "P", "type": "narrative"}
    ).json()["uuid"]
    client.post(
        f"/api/projects/{pid}/documents",
        json={"title": "Doc", "content": "word " * 100},
    )
    client.post(f"/api/projects/{pid}/reindex")
    client.post(f"/api/projects/{pid}/complete")

    assert client.get("/api/gamification/ip").json()["balance"] > 0

    # Reset gamification.
    r = client.post(
        "/api/admin/reset-gamification",
        json={"confirm": "RESET GAMIFICATION"},
    )
    assert r.status_code == 200
    assert client.get("/api/gamification/ip").json()["balance"] == 0


def test_reset_gamification_keeps_projects(client):
    pid = client.post(
        "/api/projects", json={"name": "Keep Me", "type": "narrative"}
    ).json()["uuid"]

    client.post(
        "/api/admin/reset-gamification",
        json={"confirm": "RESET GAMIFICATION"},
    )

    # Project still there.
    r = client.get(f"/api/projects/{pid}")
    assert r.status_code == 200
    assert r.json()["name"] == "Keep Me"


def test_factory_reset_requires_confirmation(client):
    r = client.post("/api/admin/factory-reset", json={"confirm": "wrong"})
    assert r.status_code == 400


def test_factory_reset_deletes_everything(client):
    pid = client.post(
        "/api/projects", json={"name": "Gone", "type": "narrative"}
    ).json()["uuid"]

    r = client.post(
        "/api/admin/factory-reset",
        json={"confirm": "DELETE EVERYTHING"},
    )
    assert r.status_code == 200

    # Project is gone.
    r = client.get(f"/api/projects/{pid}")
    assert r.status_code == 404
    # Project list is empty.
    assert client.get("/api/projects").json() == []