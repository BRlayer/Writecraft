"""Tests for the gamification endpoints."""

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


def test_get_state(client):
    r = client.get("/api/gamification/state")
    assert r.status_code == 200
    data = r.json()
    assert data["state"]["enabled"] == "1"
    assert data["goals"]["daily_words"]["target"] == 300
    assert data["ip"]["balance"] == 0


def test_patch_state_toggle(client):
    r = client.patch("/api/gamification/state", json={"enabled": "0"})
    assert r.status_code == 200
    assert r.json()["state"]["enabled"] == "0"


def test_patch_state_unknown_key_ignored(client):
    r = client.patch("/api/gamification/state", json={"bogus": "x"})
    assert r.status_code == 200
    assert "bogus" not in r.json()["state"]


def test_patch_goal(client):
    r = client.patch("/api/gamification/goals/daily_words", json={"target": 500, "enabled": True})
    assert r.status_code == 200
    assert r.json()["goals"]["daily_words"]["target"] == 500


def test_patch_goal_unknown(client):
    r = client.patch("/api/gamification/goals/unknown", json={"target": 100, "enabled": True})
    assert r.status_code == 400


def test_get_ip_empty(client):
    r = client.get("/api/gamification/ip")
    assert r.status_code == 200
    assert r.json() == {"balance": 0, "earned": 0, "spent": 0}


def test_get_achievements_empty(client):
    r = client.get("/api/gamification/achievements")
    assert r.status_code == 200
    data = r.json()
    assert data["unlocked"] == []
    assert data["unlocked_count"] == 0
    assert data["total"] >= 20  # catalog is loaded