"""Tests for the Timeline endpoints."""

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
    return client.post(
        "/api/projects", json={"name": "P", "type": "narrative"}
    ).json()["uuid"]


def test_create_event(client):
    pid = _setup(client)
    r = client.post(
        f"/api/projects/{pid}/timeline",
        json={"title": "The beginning", "when_text": "Day 1", "description": "It starts."},
    )
    assert r.status_code == 201
    data = r.json()
    assert data["title"] == "The beginning"
    assert data["when_text"] == "Day 1"


def test_create_event_missing_project(client):
    r = client.post(
        "/api/projects/does-not-exist/timeline",
        json={"title": "X"},
    )
    assert r.status_code == 404


def test_list_events_ordered(client):
    pid = _setup(client)
    client.post(f"/api/projects/{pid}/timeline", json={"title": "B", "order_index": 2})
    client.post(f"/api/projects/{pid}/timeline", json={"title": "A", "order_index": 1})
    r = client.get(f"/api/projects/{pid}/timeline")
    titles = [e["title"] for e in r.json()]
    assert titles == ["A", "B"]


def test_get_event(client):
    pid = _setup(client)
    ev = client.post(f"/api/projects/{pid}/timeline", json={"title": "X"}).json()
    r = client.get(f"/api/projects/{pid}/timeline/{ev['id']}")
    assert r.status_code == 200
    assert r.json()["title"] == "X"


def test_get_event_404(client):
    pid = _setup(client)
    r = client.get(f"/api/projects/{pid}/timeline/does-not-exist")
    assert r.status_code == 404


def test_update_event(client):
    pid = _setup(client)
    ev = client.post(f"/api/projects/{pid}/timeline", json={"title": "Old"}).json()
    r = client.patch(
        f"/api/projects/{pid}/timeline/{ev['id']}",
        json={"title": "New", "when_text": "Later"},
    )
    assert r.status_code == 200
    assert r.json()["title"] == "New"
    assert r.json()["when_text"] == "Later"


def test_delete_event(client):
    pid = _setup(client)
    ev = client.post(f"/api/projects/{pid}/timeline", json={"title": "X"}).json()
    r = client.delete(f"/api/projects/{pid}/timeline/{ev['id']}")
    assert r.status_code == 204
    r = client.get(f"/api/projects/{pid}/timeline/{ev['id']}")
    assert r.status_code == 404