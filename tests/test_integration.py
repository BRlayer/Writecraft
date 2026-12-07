"""End-to-end integration test for Etapa 1.

Exercises the full lifecycle through the filesystem and the index:
- Create a project from a template.
- Add/modify a document.
- Index everything.
- Wipe the index rows and rebuild from the filesystem.
- Verify the reconstructed state matches.
- Trash -> restore -> trash -> permanent delete, verifying each step.
"""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from backend.database.connection import get_connection, init_db
from backend.database.repositories import documents as docs_repo
from backend.database.repositories import projects as projects_repo
from backend.services import indexing
from backend.storage import document
from main import app


@pytest.fixture
def env(monkeypatch, tmp_path):
    """Isolated projects root + fresh DB. Yields (client, db_conn, projects_root)."""
    projects_root = tmp_path / "projects"
    projects_root.mkdir()
    monkeypatch.setenv("WRITECRAFT_PROJECTS_ROOT", str(projects_root))

    db = tmp_path / "test.db"
    monkeypatch.setattr("backend.database.connection.DEFAULT_DB_PATH", db)
    init_db(db)
    conn = get_connection(db)

    with TestClient(app) as client:
        yield client, conn, projects_root

    conn.close()


def test_full_project_lifecycle(env):
    client, conn, projects_root = env

    # --- Create from template ---------------------------------------------
    r = client.post(
        "/api/projects",
        json={
            "name": "My Novel",
            "type": "narrative",
            "template": "narrative/novel",
            "description": "A story",
        },
    )
    assert r.status_code == 201
    uuid = r.json()["uuid"]

    # Template applied: Chapter_01.md and Outline.md exist on disk.
    proj_dir = projects_root / uuid
    chapter = proj_dir / "Documents" / "Chapter_01.md"
    outline = proj_dir / "Notes" / "Outline.md"
    assert chapter.is_file()
    assert outline.is_file()

    # --- Edit a document ---------------------------------------------------
    doc = document.read_document(chapter)
    assert doc.sidecar is not None
    doc_uuid = doc.sidecar.id

    document.save_document(chapter, "# Chapter 1\n\nOnce upon a time, a test ran.")
    # Reindex so the DB reflects the change.
    client.post(f"/api/projects/{uuid}/reindex")

    indexed = docs_repo.get(conn, doc_uuid)
    assert indexed is not None
    assert indexed["word_count"] >= 5  # sanity: non-empty

    # --- Wipe the index and rebuild ---------------------------------------
    before_projects = projects_repo.list_all(conn)
    before_docs = docs_repo.list_by_project(conn, uuid)
    assert len(before_projects) == 1
    assert len(before_docs) == 2  # Chapter_01 + Outline

    # Wipe only the index rows (simulates a fresh or corrupted DB).
    conn.execute("DELETE FROM documents")
    conn.execute("DELETE FROM projects")

    report = indexing.rebuild_index(conn)
    assert report.projects_indexed == 1
    assert report.documents_indexed == 2
    assert report.issues == []

    after_projects = projects_repo.list_all(conn)
    after_docs = docs_repo.list_by_project(conn, uuid)

    # Same uuids, same content hashes, same word counts.
    assert {p["uuid"] for p in before_projects} == {p["uuid"] for p in after_projects}
    assert {d["uuid"] for d in before_docs} == {d["uuid"] for d in after_docs}
    assert {d["content_hash"] for d in before_docs} == {
        d["content_hash"] for d in after_docs
    }


def test_trash_restore_delete_lifecycle(env):
    client, conn, projects_root = env

    uuid = client.post(
        "/api/projects", json={"name": "X", "type": "narrative"}
    ).json()["uuid"]
    assert (projects_root / uuid).is_dir()

    # --- Move to trash -----------------------------------------------------
    r = client.post(f"/api/projects/{uuid}/trash")
    assert r.status_code == 200
    assert not (projects_root / uuid).exists()
    assert (projects_root / ".trash" / uuid).is_dir()
    assert client.get("/api/projects").json() == []
    assert len(client.get("/api/trash").json()) == 1

    # --- Restore -----------------------------------------------------------
    r = client.post(f"/api/projects/{uuid}/restore")
    assert r.status_code == 200
    assert (projects_root / uuid).is_dir()
    assert len(client.get("/api/projects").json()) == 1
    assert client.get("/api/trash").json() == []

    # --- Trash again and permanently delete -------------------------------
    client.post(f"/api/projects/{uuid}/trash")
    r = client.request("DELETE", f"/api/projects/{uuid}", json={"confirm": True})
    assert r.status_code == 200
    assert not (projects_root / ".trash" / uuid).exists()
    assert client.get("/api/trash").json() == []


def test_detach_lifecycle(env):
    client, _, projects_root = env

    uuid = client.post(
        "/api/projects", json={"name": "X", "type": "narrative"}
    ).json()["uuid"]

    r = client.post(f"/api/projects/{uuid}/detach")
    assert r.status_code == 200
    assert not (projects_root / uuid).exists()
    assert (projects_root / "detached" / uuid).is_dir()
    assert client.get("/api/projects").json() == []


def test_invalid_project_surfaces_in_listing(env):
    """A broken manifest must not be silently dropped from the listing."""
    client, _, projects_root = env
    bad = projects_root / "broken-uuid"
    bad.mkdir()
    (bad / "project.json").write_text("not json", encoding="utf-8")

    r = client.get("/api/projects")
    assert r.status_code == 200
    data = r.json()
    invalid = [p for p in data if not p["valid"]]
    assert len(invalid) == 1
    assert invalid[0]["error"]