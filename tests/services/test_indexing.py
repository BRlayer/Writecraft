"""Tests for the filesystem → SQLite indexer."""

from __future__ import annotations

import pytest

from backend.core.projects import project as project_mod
from backend.database.connection import get_connection, init_db
from backend.database.repositories import documents as docs_repo
from backend.database.repositories import projects as projects_repo
from backend.services import indexing
from backend.storage import document, sidecar


@pytest.fixture
def env(monkeypatch, tmp_path):
    """Isolated projects root + a fresh DB. Returns (conn, projects_root)."""
    projects_root = tmp_path / "projects"
    projects_root.mkdir()
    monkeypatch.setenv("WRITECRAFT_PROJECTS_ROOT", str(projects_root))

    db = tmp_path / "test.db"
    init_db(db)
    conn = get_connection(db)
    yield conn, projects_root
    conn.close()


def test_index_all_empty(env):
    conn, _ = env
    report = indexing.index_all(conn)
    assert report.projects_indexed == 0
    assert report.documents_indexed == 0
    assert report.issues == []


def test_index_all_discovers_project(env):
    conn, _ = env
    p = project_mod.create_project(name="Novel", type="narrative")

    report = indexing.index_all(conn)
    assert report.projects_indexed == 1
    assert report.documents_indexed == 0
    assert report.issues == []

    row = projects_repo.get(conn, p.uuid)
    assert row is not None
    assert row["name"] == "Novel"
    assert row["path"] == p.uuid  # relative path: just the uuid


def test_index_all_indexes_documents(env):
    conn, _ = env
    p = project_mod.create_project(name="Novel", type="narrative")
    document.create_document(p.dir / "Documents", "Chapter 01", "Hello world")
    document.create_document(p.dir / "Notes", "Ideas", "First idea here")

    report = indexing.index_all(conn)
    assert report.projects_indexed == 1
    assert report.documents_indexed == 2

    rows = docs_repo.list_by_project(conn, p.uuid)
    assert len(rows) == 2
    paths = {r["path"] for r in rows}
    assert paths == {"Documents/Chapter 01.md", "Notes/Ideas.md"}

    chapter = next(r for r in rows if r["path"] == "Documents/Chapter 01.md")
    assert chapter["title"] == "Chapter 01"
    assert chapter["word_count"] == 2  # "Hello world"


def test_index_all_reports_sidecar_missing(env):
    conn, _ = env
    p = project_mod.create_project(name="Novel", type="narrative")
    orphan = p.dir / "Documents" / "orphan.md"
    orphan.write_text("no sidecar here", encoding="utf-8")

    report = indexing.index_all(conn)
    assert report.documents_indexed == 0
    assert report.documents_skipped == 1
    assert len(report.issues) == 1
    assert report.issues[0].kind == "sidecar_missing"


def test_index_all_reports_invalid_manifest(env):
    conn, projects_root = env
    bad = projects_root / "bad-uuid"
    bad.mkdir()
    (bad / "project.json").write_text("not json", encoding="utf-8")

    report = indexing.index_all(conn)
    assert report.projects_indexed == 0
    assert report.projects_skipped == 1
    assert any(i.kind == "invalid_manifest" for i in report.issues)


def test_index_all_ignores_unindexed_subfolders(env):
    conn, _ = env
    p = project_mod.create_project(name="Novel", type="narrative")
    # Write a .md outside Documents/ and Notes/.
    other = p.dir / "Resources" / "reference.md"
    other.write_text("x", encoding="utf-8")

    report = indexing.index_all(conn)
    assert report.documents_indexed == 0


def test_index_all_is_idempotent(env):
    conn, _ = env
    p = project_mod.create_project(name="Novel", type="narrative")
    document.create_document(p.dir / "Documents", "Chapter", "Hello")

    r1 = indexing.index_all(conn)
    r2 = indexing.index_all(conn)

    assert r1.projects_indexed == r2.projects_indexed == 1
    assert r1.documents_indexed == r2.documents_indexed == 1
    assert r1.projects_removed == r2.projects_removed == 0
    assert r1.documents_removed == r2.documents_removed == 0


def test_index_all_removes_stale_project(env):
    conn, projects_root = env
    p = project_mod.create_project(name="Novel", type="narrative")
    indexing.index_all(conn)
    assert projects_repo.get(conn, p.uuid) is not None

    # Remove the project from disk.
    import shutil
    shutil.rmtree(p.dir)

    report = indexing.index_all(conn)
    assert report.projects_removed == 1
    assert projects_repo.get(conn, p.uuid) is None


def test_index_all_removes_stale_document(env):
    conn, _ = env
    p = project_mod.create_project(name="Novel", type="narrative")
    doc = document.create_document(p.dir / "Documents", "Chapter", "x")
    indexing.index_all(conn)
    assert docs_repo.get(conn, doc.sidecar.id) is not None

    # Delete both .md and sidecar from disk.
    doc.path.unlink()
    sidecar.sidecar_path_for(doc.path).unlink()

    report = indexing.index_all(conn)
    assert report.documents_removed == 1
    assert docs_repo.get(conn, doc.sidecar.id) is None


def test_index_project_single(env):
    conn, _ = env
    p = project_mod.create_project(name="Novel", type="narrative")
    document.create_document(p.dir / "Documents", "Chapter", "Hello")

    report = indexing.index_project(conn, p)
    assert report.projects_indexed == 1
    assert report.documents_indexed == 1


def test_rebuild_index_clears_and_rebuilds(env):
    conn, _ = env
    p = project_mod.create_project(name="Novel", type="narrative")
    document.create_document(p.dir / "Documents", "Chapter", "Hello")

    indexing.index_all(conn)
    assert len(projects_repo.list_all(conn)) == 1
    assert len(docs_repo.list_by_project(conn, p.uuid)) == 1

    report = indexing.rebuild_index(conn)
    assert report.projects_indexed == 1
    assert report.documents_indexed == 1
    assert len(projects_repo.list_all(conn)) == 1
    assert len(docs_repo.list_by_project(conn, p.uuid)) == 1


def test_rebuild_index_after_wipe(env):
    """Wipe the DB and rebuild from filesystem: state should match."""
    conn, _ = env
    p = project_mod.create_project(name="Novel", type="narrative")
    document.create_document(p.dir / "Documents", "A", "one")
    document.create_document(p.dir / "Notes", "B", "two")

    indexing.index_all(conn)
    before = {
        "projects": projects_repo.list_all(conn),
        "docs": docs_repo.list_by_project(conn, p.uuid),
    }

    # Simulate a fresh DB (drop rows, not the DB).
    conn.execute("DELETE FROM documents")
    conn.execute("DELETE FROM projects")

    indexing.rebuild_index(conn)
    after = {
        "projects": projects_repo.list_all(conn),
        "docs": docs_repo.list_by_project(conn, p.uuid),
    }

    # Compare key fields (timestamps are stable in the manifest/sidecars).
    assert [r["uuid"] for r in before["projects"]] == [
        r["uuid"] for r in after["projects"]
    ]
    assert [r["uuid"] for r in before["docs"]] == [r["uuid"] for r in after["docs"]]