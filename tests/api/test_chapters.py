"""Tests for the Chapter Planner endpoints."""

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


def test_create_chapter(client):
    pid = _setup(client)
    r = client.post(
        f"/api/projects/{pid}/chapters",
        json={"title": "Chapter 1", "summary": "It begins."},
    )
    assert r.status_code == 201
    data = r.json()
    assert data["title"] == "Chapter 1"
    assert data["summary"] == "It begins."
    assert data["document_uuid"] is None


def test_list_chapters_ordered(client):
    pid = _setup(client)
    client.post(f"/api/projects/{pid}/chapters", json={"title": "B", "order_index": 2})
    client.post(f"/api/projects/{pid}/chapters", json={"title": "A", "order_index": 1})
    r = client.get(f"/api/projects/{pid}/chapters")
    assert [c["title"] for c in r.json()] == ["A", "B"]


def test_get_chapter(client):
    pid = _setup(client)
    ch = client.post(f"/api/projects/{pid}/chapters", json={"title": "X"}).json()
    r = client.get(f"/api/projects/{pid}/chapters/{ch['id']}")
    assert r.status_code == 200
    assert r.json()["title"] == "X"


def test_update_chapter(client):
    pid = _setup(client)
    ch = client.post(f"/api/projects/{pid}/chapters", json={"title": "Old"}).json()
    r = client.patch(
        f"/api/projects/{pid}/chapters/{ch['id']}",
        json={"title": "New", "summary": "Updated."},
    )
    assert r.status_code == 200
    assert r.json()["title"] == "New"
    assert r.json()["summary"] == "Updated."


def test_link_document(client):
    pid = _setup(client)
    doc = client.post(
        f"/api/projects/{pid}/documents",
        json={"title": "Doc", "content": "x"},
    ).json()
    ch = client.post(
        f"/api/projects/{pid}/chapters",
        json={"title": "Ch", "document_uuid": doc["uuid"]},
    ).json()
    assert ch["document_uuid"] == doc["uuid"]


def test_delete_chapter(client):
    pid = _setup(client)
    ch = client.post(f"/api/projects/{pid}/chapters", json={"title": "X"}).json()
    r = client.delete(f"/api/projects/{pid}/chapters/{ch['id']}")
    assert r.status_code == 204