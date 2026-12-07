"""Tests for the achievements endpoints."""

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


def test_achievements_returns_catalog(client):
    r = client.get("/api/gamification/achievements")
    assert r.status_code == 200
    data = r.json()
    assert data["total"] >= 20
    assert data["unlocked_count"] == 0
    assert all("progress" in c for c in data["catalog"])
    assert all("target" in c for c in data["catalog"])


def test_evaluate_endpoint(client):
    r = client.post("/api/gamification/achievements/evaluate")
    assert r.status_code == 200
    data = r.json()
    assert "newly_unlocked" in data


def test_unlock_after_activity(client):
    # Create a project with words.
    pid = client.post(
        "/api/projects", json={"name": "P", "type": "narrative"}
    ).json()["uuid"]
    client.post(
        f"/api/projects/{pid}/documents",
        json={"title": "Doc", "content": "word " * 100},
    )
    client.post(f"/api/projects/{pid}/reindex")

    # Evaluate.
    r = client.post("/api/gamification/achievements/evaluate")
    assert r.status_code == 200

    # Check that some achievements are now unlocked.
    r = client.get("/api/gamification/achievements")
    data = r.json()
    assert data["unlocked_count"] >= 1