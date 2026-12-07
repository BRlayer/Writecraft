"""Tests for project folder endpoints."""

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


def test_create_folder(client):
    pid = _setup(client)
    r = client.post(f"/api/projects/{pid}/folders", json={"name": "Drafts"})
    assert r.status_code == 201
    assert r.json()["path"] == "Drafts"


def test_create_folder_collision(client):
    pid = _setup(client)
    client.post(f"/api/projects/{pid}/folders", json={"name": "Drafts"})
    r = client.post(f"/api/projects/{pid}/folders", json={"name": "Drafts"})
    assert r.status_code == 400


def test_list_folders_includes_standard(client):
    pid = _setup(client)
    r = client.get(f"/api/projects/{pid}/folders")
    assert r.status_code == 200
    paths = [f["path"] for f in r.json()]
    assert "Documents" in paths
    assert "Notes" in paths


def test_create_folder_inside_folder(client):
    pid = _setup(client)
    client.post(f"/api/projects/{pid}/folders", json={"name": "Drafts"})
    r = client.post(
        f"/api/projects/{pid}/folders",
        json={"name": "Chapter1", "parent": "Drafts"},
    )
    assert r.status_code == 201
    assert r.json()["path"] == "Drafts/Chapter1"