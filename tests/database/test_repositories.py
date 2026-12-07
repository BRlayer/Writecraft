"""Tests for the SQL repositories."""

from __future__ import annotations

import pytest

from backend.database.connection import get_connection, init_db
from backend.database.repositories import documents as docs_repo
from backend.database.repositories import projects as projects_repo
from backend.storage.project_manifest import ProjectManifest


@pytest.fixture
def conn(tmp_path):
    db = tmp_path / "test.db"
    init_db(db)
    c = get_connection(db)
    yield c
    c.close()


def _manifest(**overrides) -> ProjectManifest:
    base = {
        "id": "p-1",
        "name": "Test",
        "type": "narrative",
        "created_at": "2026-12-07T10:00:00+00:00",
        "updated_at": "2026-12-07T10:00:00+00:00",
        "settings": {"word_goal": 1000},
    }
    base.update(overrides)
    return ProjectManifest.model_validate(base)


def test_project_insert_and_get(conn):
    projects_repo.insert(conn, _manifest(), "p-1")
    row = projects_repo.get(conn, "p-1")
    assert row is not None
    assert row["name"] == "Test"
    assert row["path"] == "p-1"
    assert row["word_goal"] == 1000


def test_project_upsert_updates_fields(conn):
    projects_repo.insert(conn, _manifest(), "p-1")
    projects_repo.insert(conn, _manifest(name="Renamed"), "p-1")
    row = projects_repo.get(conn, "p-1")
    assert row["name"] == "Renamed"


def test_project_list_all(conn):
    projects_repo.insert(conn, _manifest(id="a", name="A"), "a")
    projects_repo.insert(conn, _manifest(id="b", name="B"), "b")
    rows = projects_repo.list_all(conn)
    assert [r["name"] for r in rows] == ["A", "B"]


def test_project_list_uuids(conn):
    projects_repo.insert(conn, _manifest(id="a"), "a")
    projects_repo.insert(conn, _manifest(id="b"), "b")
    assert projects_repo.list_uuids(conn) == {"a", "b"}


def test_project_delete_cascades_documents(conn):
    projects_repo.insert(conn, _manifest(id="p"), "p")
    docs_repo.upsert(
        conn,
        uuid="d-1",
        project_uuid="p",
        path="Documents/a.md",
        title="A",
        format="markdown",
        content_hash="h",
        word_count=3,
        created_at="2026-12-07T10:00:00+00:00",
        updated_at="2026-12-07T10:00:00+00:00",
    )
    projects_repo.delete(conn, "p")
    assert projects_repo.get(conn, "p") is None
    assert docs_repo.get(conn, "d-1") is None


def test_document_upsert_and_get(conn):
    projects_repo.insert(conn, _manifest(id="p"), "p")
    docs_repo.upsert(
        conn,
        uuid="d-1",
        project_uuid="p",
        path="Documents/a.md",
        title="A",
        format="markdown",
        content_hash="h1",
        word_count=3,
        created_at="2026-12-07T10:00:00+00:00",
        updated_at="2026-12-07T10:00:00+00:00",
    )
    row = docs_repo.get(conn, "d-1")
    assert row["title"] == "A"
    assert row["content_hash"] == "h1"


def test_document_upsert_updates(conn):
    projects_repo.insert(conn, _manifest(id="p"), "p")
    docs_repo.upsert(
        conn,
        uuid="d-1",
        project_uuid="p",
        path="Documents/a.md",
        title="A",
        format="markdown",
        content_hash="h1",
        word_count=3,
        created_at="2026-12-07T10:00:00+00:00",
        updated_at="2026-12-07T10:00:00+00:00",
    )
    docs_repo.upsert(
        conn,
        uuid="d-1",
        project_uuid="p",
        path="Documents/a.md",
        title="A",
        format="markdown",
        content_hash="h2",
        word_count=5,
        created_at="2026-12-07T10:00:00+00:00",
        updated_at="2026-12-07T11:00:00+00:00",
    )
    row = docs_repo.get(conn, "d-1")
    assert row["content_hash"] == "h2"
    assert row["word_count"] == 5


def test_document_list_by_project(conn):
    projects_repo.insert(conn, _manifest(id="p"), "p")
    for i in (1, 2):
        docs_repo.upsert(
            conn,
            uuid=f"d-{i}",
            project_uuid="p",
            path=f"Documents/{i}.md",
            title=f"D{i}",
            format="markdown",
            content_hash=f"h{i}",
            word_count=0,
            created_at="x",
            updated_at="x",
        )
    rows = docs_repo.list_by_project(conn, "p")
    assert len(rows) == 2
    assert {r["path"] for r in rows} == {"Documents/1.md", "Documents/2.md"}


def test_document_delete(conn):
    projects_repo.insert(conn, _manifest(id="p"), "p")
    docs_repo.upsert(
        conn,
        uuid="d-1",
        project_uuid="p",
        path="Documents/a.md",
        title="A",
        format="markdown",
        content_hash="h",
        word_count=0,
        created_at="x",
        updated_at="x",
    )
    docs_repo.delete(conn, "d-1")
    assert docs_repo.get(conn, "d-1") is None