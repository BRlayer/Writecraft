"""Tests for gamification notification endpoints."""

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


def test_notifications_empty(client):
    r = client.get("/api/gamification/notifications")
    assert r.status_code == 200
    assert r.json()["notifications"] == []
    assert r.json()["unread_count"] == 0


def test_unread_count_endpoint(client):
    r = client.get("/api/gamification/notifications/unread-count")
    assert r.status_code == 200
    assert r.json()["unread_count"] == 0


def test_notifications_after_achievement(client):
    # Create a project and complete it to trigger achievements.
    pid = client.post(
        "/api/projects", json={"name": "P", "type": "narrative"}
    ).json()["uuid"]
    client.post(
        f"/api/projects/{pid}/documents",
        json={"title": "Doc", "content": "word " * 100},
    )
    client.post(f"/api/projects/{pid}/reindex")
    client.post("/api/gamification/achievements/evaluate")

    r = client.get("/api/gamification/notifications")
    data = r.json()
    assert data["unread_count"] >= 1
    assert any(n["kind"] == "achievement" for n in data["notifications"])


def test_mark_read(client):
    # Trigger some notification.
    pid = client.post(
        "/api/projects", json={"name": "P", "type": "narrative"}
    ).json()["uuid"]
    client.post(
        f"/api/projects/{pid}/documents",
        json={"title": "Doc", "content": "word " * 100},
    )
    client.post(f"/api/projects/{pid}/reindex")
    client.post("/api/gamification/achievements/evaluate")

    notifs = client.get("/api/gamification/notifications").json()["notifications"]
    if notifs:
        nid = notifs[0]["id"]
        client.post(f"/api/gamification/notifications/{nid}/read")
        # Unread count decreased.
        after = client.get("/api/gamification/notifications/unread-count").json()
        assert after["unread_count"] < len(notifs)


def test_mark_all_read(client):
    # Trigger notifications.
    pid = client.post(
        "/api/projects", json={"name": "P", "type": "narrative"}
    ).json()["uuid"]
    client.post(
        f"/api/projects/{pid}/documents",
        json={"title": "Doc", "content": "word " * 100},
    )
    client.post(f"/api/projects/{pid}/reindex")
    client.post("/api/gamification/achievements/evaluate")

    client.post("/api/gamification/notifications/read-all")
    after = client.get("/api/gamification/notifications/unread-count").json()
    assert after["unread_count"] == 0