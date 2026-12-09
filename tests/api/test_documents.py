"""Tests for the document endpoints."""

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


def _create_project(client, name="P") -> str:
    return client.post(
        "/api/projects", json={"name": name, "type": "narrative"}
    ).json()["uuid"]


def _create_doc(client, project_uuid, title="Doc", content="hello") -> dict:
    r = client.post(
        f"/api/projects/{project_uuid}/documents",
        json={"title": title, "content": content},
    )
    assert r.status_code == 201, r.text
    return r.json()


def test_create_document(client):
    pid = _create_project(client)
    data = _create_doc(client, pid, "Chapter 1", "Once upon a time.")
    assert data["title"] == "Chapter 1"
    assert data["path"] == "Documents/Chapter 1.md"
    assert data["content"] == "Once upon a time."
    assert data["uuid"]
    assert data["content_hash"]


def test_create_document_in_notes(client):
    pid = _create_project(client)
    r = client.post(
        f"/api/projects/{pid}/documents",
        json={"title": "Idea", "content": "x", "folder": "Notes"},
    )
    assert r.status_code == 201
    assert r.json()["path"] == "Notes/Idea.md"


def test_create_document_in_custom_folder(client):
    pid = _create_project(client)
    r = client.post(
        f"/api/projects/{pid}/documents",
        json={"title": "X", "content": "", "folder": "Resources"},
    )
    assert r.status_code == 201
    assert r.json()["path"] == "Resources/X.md"


def test_create_document_rejects_writecraft_folder(client):
    pid = _create_project(client)
    r = client.post(
        f"/api/projects/{pid}/documents",
        json={"title": "X", "content": "", "folder": ".writecraft/versions"},
    )
    assert r.status_code == 400


def test_create_document_in_missing_project(client):
    r = client.post(
        "/api/projects/does-not-exist/documents",
        json={"title": "X"},
    )
    assert r.status_code == 404


def test_get_document(client):
    pid = _create_project(client)
    doc = _create_doc(client, pid, content="hello world")

    r = client.get(f"/api/projects/{pid}/documents/{doc['uuid']}")
    assert r.status_code == 200
    data = r.json()
    assert data["content"] == "hello world"
    assert data["word_count"] == 2
    assert data["content_hash"] == doc["content_hash"]


def test_get_document_not_indexed(client):
    pid = _create_project(client)
    r = client.get(f"/api/projects/{pid}/documents/unknown-uuid")
    assert r.status_code == 404


def test_save_document(client):
    pid = _create_project(client)
    doc = _create_doc(client, pid, content="v1")

    r = client.put(
        f"/api/projects/{pid}/documents/{doc['uuid']}",
        json={"content": "v2 updated"},
    )
    assert r.status_code == 200
    data = r.json()
    assert data["content"] == "v2 updated"
    assert data["content_hash"] != doc["content_hash"]
    assert data["word_count"] == 2


def test_save_document_with_correct_hash(client):
    pid = _create_project(client)
    doc = _create_doc(client, pid, content="v1")

    r = client.put(
        f"/api/projects/{pid}/documents/{doc['uuid']}",
        json={"content": "v2", "expected_hash": doc["content_hash"]},
    )
    assert r.status_code == 200


def test_save_document_with_wrong_hash_returns_409(client):
    pid = _create_project(client)
    doc = _create_doc(client, pid, content="v1")

    r = client.put(
        f"/api/projects/{pid}/documents/{doc['uuid']}",
        json={"content": "v2", "expected_hash": "wrong"},
    )
    assert r.status_code == 409
    detail = r.json()["detail"]
    assert "current_hash" in detail
    assert detail["current_hash"] == doc["content_hash"]


def test_save_document_not_indexed(client):
    pid = _create_project(client)
    r = client.put(
        f"/api/projects/{pid}/documents/unknown-uuid",
        json={"content": "x"},
    )
    assert r.status_code == 404


def test_rename_document(client):
    pid = _create_project(client)
    doc = _create_doc(client, pid, title="Old")

    r = client.patch(
        f"/api/projects/{pid}/documents/{doc['uuid']}",
        json={"title": "New"},
    )
    assert r.status_code == 200
    data = r.json()
    assert data["title"] == "New"
    assert data["path"] == "Documents/New.md"
    assert data["uuid"] == doc["uuid"]


def test_rename_document_collision(client):
    pid = _create_project(client)
    a = _create_doc(client, pid, title="A")
    _create_doc(client, pid, title="B")

    r = client.patch(
        f"/api/projects/{pid}/documents/{a['uuid']}",
        json={"title": "B"},
    )
    assert r.status_code == 409


def test_delete_document_requires_confirmation(client):
    pid = _create_project(client)
    doc = _create_doc(client, pid)
    r = client.request(
        "DELETE",
        f"/api/projects/{pid}/documents/{doc['uuid']}",
        json={"confirm": False},
    )
    assert r.status_code == 400


def test_delete_document_moves_to_trash(client):
    pid = _create_project(client)
    doc = _create_doc(client, pid, content="bye")

    r = client.request(
        "DELETE",
        f"/api/projects/{pid}/documents/{doc['uuid']}",
        json={"confirm": True},
    )
    assert r.status_code == 200
    assert r.json()["status"] == "deleted"

    # Not readable via API.
    r = client.get(f"/api/projects/{pid}/documents/{doc['uuid']}")
    assert r.status_code == 404

    # List of documents no longer includes it.
    docs = client.get(f"/api/projects/{pid}/documents").json()
    assert all(d["uuid"] != doc["uuid"] for d in docs)

def test_delete_document_twice_preserves_both_in_trash(client, tmp_path):
    pid = _create_project(client)

    # Create and delete a doc.
    doc1 = _create_doc(client, pid, title="test")
    client.request("DELETE", f"/api/projects/{pid}/documents/{doc1['uuid']}", json={"confirm": True})

    # Create another doc with the same name and delete it.
    doc2 = _create_doc(client, pid, title="test")
    r = client.request("DELETE", f"/api/projects/{pid}/documents/{doc2['uuid']}", json={"confirm": True})
    assert r.status_code == 200

    # Both versions should be in the trash folder (different names).
    from backend.storage import paths
    project_dir = paths.get_projects_root() / pid
    trash_dir = project_dir / ".writecraft" / "trash"
    md_files = list(trash_dir.glob("test*.md"))
    assert len(md_files) >= 2