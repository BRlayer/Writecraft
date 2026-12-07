"""Tests for version endpoints."""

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
    pid = client.post(
        "/api/projects", json={"name": "P", "type": "narrative"}
    ).json()["uuid"]
    did = client.post(
        f"/api/projects/{pid}/documents",
        json={"title": "Doc", "content": "v1 content"},
    ).json()["uuid"]
    return pid, did


def test_create_version(client):
    pid, did = _setup(client)
    r = client.post(f"/api/projects/{pid}/documents/{did}/versions", json={})
    assert r.status_code == 201
    assert r.json()["id"]


def test_create_version_with_explicit_content(client):
    pid, did = _setup(client)
    r = client.post(
        f"/api/projects/{pid}/documents/{did}/versions",
        json={"content": "snapshot content"},
    )
    assert r.status_code == 201
    version_id = r.json()["id"]
    # Read it back.
    r = client.get(f"/api/projects/{pid}/documents/{did}/versions/{version_id}")
    assert r.json()["content"] == "snapshot content"


def test_list_versions(client):
    pid, did = _setup(client)
    client.post(f"/api/projects/{pid}/documents/{did}/versions", json={})
    client.post(f"/api/projects/{pid}/documents/{did}/versions", json={})
    r = client.get(f"/api/projects/{pid}/documents/{did}/versions")
    assert r.status_code == 200
    assert len(r.json()) == 2


def test_restore_version(client):
    pid, did = _setup(client)
    # Save a version of the current content.
    v = client.post(f"/api/projects/{pid}/documents/{did}/versions", json={}).json()
    # Change the document.
    client.put(
        f"/api/projects/{pid}/documents/{did}", json={"content": "new content"}
    )
    # Restore the version.
    r = client.post(
        f"/api/projects/{pid}/documents/{did}/versions/{v['id']}/restore"
    )
    assert r.status_code == 200
    data = r.json()
    assert data["restored_from"] == v["id"]
    assert data["new_version_id"]  # pre-restore snapshot created

    # Document now has the restored content.
    doc = client.get(f"/api/projects/{pid}/documents/{did}").json()
    assert "v1 content" in doc["content"]

    # The pre-restore snapshot exists.
    versions = client.get(f"/api/projects/{pid}/documents/{did}/versions").json()
    assert any(x["id"] == data["new_version_id"] for x in versions)


def test_restore_missing_version(client):
    pid, did = _setup(client)
    r = client.post(
        f"/api/projects/{pid}/documents/{did}/versions/does-not-exist/restore"
    )
    assert r.status_code == 404