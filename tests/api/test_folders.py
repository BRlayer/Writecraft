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

def test_delete_folder(client):
    pid = _setup(client)
    client.post(f"/api/projects/{pid}/folders", json={"name": "Drafts"})
    r = client.request("DELETE", f"/api/projects/{pid}/folders/Drafts")
    assert r.status_code == 200
    assert "Drafts" in r.json()["path"]

    # No longer listed.
    folders = client.get(f"/api/projects/{pid}/folders").json()
    assert all(f["path"] != "Drafts" for f in folders)


def test_delete_folder_with_contents(client):
    pid = _setup(client)
    client.post(f"/api/projects/{pid}/folders", json={"name": "Drafts"})
    client.post(
        f"/api/projects/{pid}/documents",
        json={"title": "Chapter 1", "content": "x", "folder": "Drafts"},
    )
    r = client.request("DELETE", f"/api/projects/{pid}/folders/Drafts")
    assert r.status_code == 200

    # Documents are gone from the index.
    docs = client.get(f"/api/projects/{pid}/documents").json()
    assert all("Drafts" not in d["path"] for d in docs)


def test_delete_standard_folder_allowed(client):
    pid = _setup(client)
    r = client.request("DELETE", f"/api/projects/{pid}/folders/Documents")
    assert r.status_code == 200
    assert "Documents" in r.json()["path"]

    folders = client.get(f"/api/projects/{pid}/folders").json()
    assert all(f["path"] != "Documents" for f in folders)


def test_delete_nonexistent_folder(client):
    pid = _setup(client)
    r = client.request("DELETE", f"/api/projects/{pid}/folders/Nope")
    assert r.status_code == 400