"""Tests for project endpoints using FastAPI's TestClient."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from main import app


@pytest.fixture
def client(monkeypatch, tmp_path):
    projects_root = tmp_path / "projects"
    projects_root.mkdir()
    monkeypatch.setenv("WRITECRAFT_PROJECTS_ROOT", str(projects_root))

    # Also isolate the DB so each test is hermetic.
    db = tmp_path / "test.db"
    monkeypatch.setattr(
        "backend.database.connection.DEFAULT_DB_PATH", db
    )

    with TestClient(app) as c:
        yield c


def _create(client, **overrides):
    body = {
        "name": "My Novel",
        "type": "narrative",
        **overrides,
    }
    return client.post("/api/projects", json=body)


def test_list_projects_empty(client):
    r = client.get("/api/projects")
    assert r.status_code == 200
    assert r.json() == []


def test_create_project_returns_201(client):
    r = _create(client)
    assert r.status_code == 201
    data = r.json()
    assert data["name"] == "My Novel"
    assert data["type"] == "narrative"
    assert data["status"] == "active"
    assert data["valid"] is True
    assert data["uuid"]


def test_create_project_invalid_type_returns_400(client):
    r = client.post("/api/projects", json={"name": "X", "type": "cooking"})
    assert r.status_code == 400


def test_create_project_empty_name_returns_422(client):
    r = client.post("/api/projects", json={"name": "", "type": "narrative"})
    assert r.status_code == 422


def test_create_project_missing_name_returns_422(client):
    r = client.post("/api/projects", json={"type": "narrative"})
    assert r.status_code == 422


def test_list_projects_returns_created(client):
    _create(client)
    _create(client, name="Second")
    r = client.get("/api/projects")
    assert r.status_code == 200
    names = {p["name"] for p in r.json()}
    assert names == {"My Novel", "Second"}


def test_get_project(client):
    uuid = _create(client).json()["uuid"]
    r = client.get(f"/api/projects/{uuid}")
    assert r.status_code == 200
    data = r.json()
    assert data["uuid"] == uuid
    assert data["documents"] == []


def test_get_project_404(client):
    r = client.get("/api/projects/does-not-exist")
    assert r.status_code == 404


def test_update_project(client):
    uuid = _create(client).json()["uuid"]
    r = client.patch(
        f"/api/projects/{uuid}",
        json={"name": "Renamed", "description": "new desc"},
    )
    assert r.status_code == 200
    data = r.json()
    assert data["name"] == "Renamed"
    assert data["description"] == "new desc"


def test_update_project_only_mutable_fields(client):
    uuid = _create(client).json()["uuid"]
    r = client.patch(f"/api/projects/{uuid}", json={"status": "trashed"})
    # extra="forbid" on the schema rejects unknown fields via 422.
    assert r.status_code == 422


def test_archive_project(client):
    uuid = _create(client).json()["uuid"]
    r = client.post(f"/api/projects/{uuid}/archive")
    assert r.status_code == 200
    assert r.json()["status"] == "archived"


def test_archive_is_idempotent(client):
    uuid = _create(client).json()["uuid"]
    client.post(f"/api/projects/{uuid}/archive")
    r = client.post(f"/api/projects/{uuid}/archive")
    assert r.status_code == 200
    assert r.json()["status"] == "archived"


def test_unarchive_project(client):
    uuid = _create(client).json()["uuid"]
    client.post(f"/api/projects/{uuid}/archive")
    r = client.post(f"/api/projects/{uuid}/unarchive")
    assert r.status_code == 200
    assert r.json()["status"] == "active"


def test_list_projects_filter_by_status(client):
    _create(client)
    archived = _create(client, name="Archived").json()["uuid"]
    client.post(f"/api/projects/{archived}/archive")

    r = client.get("/api/projects", params={"status": "active"})
    assert {p["name"] for p in r.json()} == {"My Novel"}

    r = client.get("/api/projects", params={"status": "archived"})
    assert {p["name"] for p in r.json()} == {"Archived"}


def test_get_project_includes_documents(client):
    """Create a project, add a document on disk, reindex, and read it back."""
    from backend.storage import document, paths

    uuid = _create(client).json()["uuid"]
    proj_dir = paths.get_projects_root() / uuid
    document.create_document(proj_dir / "Documents", "Chapter 1", "hello world")

    r = client.post(f"/api/projects/{uuid}/reindex")
    assert r.status_code == 200
    assert r.json()["documents_indexed"] == 1

    r = client.get(f"/api/projects/{uuid}")
    docs = r.json()["documents"]
    assert len(docs) == 1
    assert docs[0]["title"] == "Chapter 1"
    assert docs[0]["word_count"] == 2


def test_list_documents_endpoint(client):
    from backend.storage import document, paths

    uuid = _create(client).json()["uuid"]
    proj_dir = paths.get_projects_root() / uuid
    document.create_document(proj_dir / "Documents", "Chapter 1", "hello")
    client.post(f"/api/projects/{uuid}/reindex")

    r = client.get(f"/api/projects/{uuid}/documents")
    assert r.status_code == 200
    assert len(r.json()) == 1


def test_list_documents_404(client):
    r = client.get("/api/projects/nope/documents")
    assert r.status_code == 404


def test_reindex_all(client):
    _create(client)
    _create(client, name="Second")
    r = client.post("/api/projects/reindex")
    assert r.status_code == 200
    data = r.json()
    assert data["projects_indexed"] == 2


def test_invalid_project_in_listing(client, tmp_path):
    """A directory under projects/ with no manifest shows up with valid=False."""
    bad = tmp_path / "projects" / "bad-uuid"
    bad.mkdir()
    (bad / "project.json").write_text("not json", encoding="utf-8")

    r = client.get("/api/projects")
    assert r.status_code == 200
    data = r.json()
    invalid = [p for p in data if not p["valid"]]
    assert len(invalid) == 1
    assert invalid[0]["error"] is not None