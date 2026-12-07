"""Tests for the writing session service."""

from __future__ import annotations

import pytest

from backend.core.projects import project as project_mod
from backend.core.sessions import service
from backend.database.connection import get_connection, init_db
from backend.storage import document


@pytest.fixture
def env(monkeypatch, tmp_path):
    projects_root = tmp_path / "projects"
    projects_root.mkdir()
    monkeypatch.setenv("WRITECRAFT_PROJECTS_ROOT", str(projects_root))

    db = tmp_path / "test.db"
    init_db(db)
    conn = get_connection(db)

    proj = project_mod.create_project(name="P", type="narrative")
    doc = document.create_document(proj.dir / "Documents", "Doc", "hello world")

    # Index the doc.
    from backend.services import indexing
    indexing.index_project(conn, proj)

    yield conn, proj.uuid, doc.sidecar.id

    conn.close()


def test_start_creates_session(env):
    conn, proj_uuid, doc_uuid = env
    s = service.start_session(conn, project_uuid=proj_uuid, document_uuid=doc_uuid)
    assert s.id > 0
    assert s.ended_at is None
    assert s.words_before == 2  # "hello world"


def test_start_is_idempotent(env):
    conn, proj_uuid, doc_uuid = env
    s1 = service.start_session(conn, project_uuid=proj_uuid, document_uuid=doc_uuid)
    s2 = service.start_session(conn, project_uuid=proj_uuid, document_uuid=doc_uuid)
    assert s1.id == s2.id


def test_start_unknown_document(env):
    conn, proj_uuid, _ = env
    with pytest.raises(LookupError):
        service.start_session(conn, project_uuid=proj_uuid, document_uuid="nope")


def test_heartbeat_accumulates_time(env):
    conn, proj_uuid, doc_uuid = env
    s = service.start_session(conn, project_uuid=proj_uuid, document_uuid=doc_uuid)
    # Heartbeat immediately: delta ~0.
    s = service.heartbeat(conn, s.id)
    assert s.active_seconds >= 0


def test_end_computes_net_words(env):
    conn, proj_uuid, doc_uuid = env
    s = service.start_session(conn, project_uuid=proj_uuid, document_uuid=doc_uuid)

    # Simulate the user adding words by updating the document's word_count.
    conn.execute("UPDATE documents SET word_count = 10 WHERE uuid = ?", (doc_uuid,))

    ended = service.end_session(conn, s.id)
    assert ended.ended_at is not None
    assert ended.words_after == 10
    assert ended.net_words == 8  # 10 - 2


def test_end_is_idempotent(env):
    conn, proj_uuid, doc_uuid = env
    s = service.start_session(conn, project_uuid=proj_uuid, document_uuid=doc_uuid)
    end1 = service.end_session(conn, s.id)
    end2 = service.end_session(conn, s.id)
    assert end1.ended_at == end2.ended_at


def test_activity_daily_updated(env):
    conn, proj_uuid, doc_uuid = env
    s = service.start_session(conn, project_uuid=proj_uuid, document_uuid=doc_uuid)
    conn.execute("UPDATE documents SET word_count = 10 WHERE uuid = ?", (doc_uuid,))
    service.end_session(conn, s.id)

    row = conn.execute("SELECT * FROM activity_daily").fetchone()
    assert row is not None
    assert row["net_words"] == 8
    assert row["sessions_count"] == 1