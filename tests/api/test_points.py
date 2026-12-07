"""Tests for gamification IP integration and project completion."""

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


def test_project_completion_awards_ip(client):
    # Create project with a template that has documents.
    pid = client.post(
        "/api/projects",
        json={"name": "P", "type": "narrative", "template": "narrative/novel"},
    ).json()["uuid"]

    # Add a document with content.
    client.post(
        f"/api/projects/{pid}/documents",
        json={"title": "Chapter 2", "content": "word " * 300},
    )

    # Reindex so word_count is up to date.
    client.post(f"/api/projects/{pid}/reindex")

    r = client.post(f"/api/projects/{pid}/complete")
    assert r.status_code == 200
    assert r.json()["status"] == "completed"

    # IP should have been awarded (project has > 250 words).
    ip = client.get("/api/gamification/ip").json()
    assert ip["balance"] > 0


def test_project_completion_idempotent(client):
    pid = client.post(
        "/api/projects", json={"name": "P", "type": "narrative"}
    ).json()["uuid"]

    client.post(f"/api/projects/{pid}/complete")
    ip1 = client.get("/api/gamification/ip").json()["balance"]

    client.post(f"/api/projects/{pid}/complete")
    ip2 = client.get("/api/gamification/ip").json()["balance"]

    assert ip1 == ip2


def test_streak_recover_insufficient_ip(client):
    r = client.post("/api/gamification/streak/recover", json={"lost_streak": 10})
    assert r.status_code == 400


def test_reroll_insufficient_ip(client):
    r = client.post("/api/gamification/challenges/daily/reroll")
    assert r.status_code == 400
    assert "Insufficient IP" in r.json()["detail"]