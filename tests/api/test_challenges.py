"""Tests for the challenges endpoints."""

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


def test_active_challenges_created(client):
    r = client.get("/api/gamification/challenges/active")
    assert r.status_code == 200
    data = r.json()
    assert data["daily"] is not None
    assert data["weekly"] is not None
    assert data["daily"]["type"] == "daily"
    assert data["weekly"]["type"] == "weekly"


def test_completed_challenges_empty(client):
    r = client.get("/api/gamification/challenges/completed")
    assert r.status_code == 200
    assert r.json()["completed"] == []


def test_reroll_insufficient_ip(client):
    r = client.post("/api/gamification/challenges/daily/reroll")
    assert r.status_code == 400