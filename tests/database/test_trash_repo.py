"""Tests for the trash SQL repository."""

from __future__ import annotations

import pytest

from backend.database.connection import get_connection, init_db
from backend.database.repositories import trash as trash_repo


@pytest.fixture
def conn(tmp_path):
    db = tmp_path / "test.db"
    init_db(db)
    c = get_connection(db)
    yield c
    c.close()


def test_upsert_and_get(conn):
    trash_repo.upsert(
        conn, uuid="a", kind="project", original_path="a", trashed_at="2026-12-07"
    )
    row = trash_repo.get(conn, "a")
    assert row["uuid"] == "a"
    assert row["kind"] == "project"


def test_upsert_updates(conn):
    trash_repo.upsert(
        conn, uuid="a", kind="project", original_path="a", trashed_at="2026-12-07"
    )
    trash_repo.upsert(
        conn, uuid="a", kind="project", original_path="a", trashed_at="2026-12-08"
    )
    row = trash_repo.get(conn, "a")
    assert row["trashed_at"] == "2026-12-08"


def test_list_all(conn):
    trash_repo.upsert(
        conn, uuid="a", kind="project", original_path="a", trashed_at="2026-12-07"
    )
    trash_repo.upsert(
        conn, uuid="b", kind="project", original_path="b", trashed_at="2026-12-08"
    )
    rows = trash_repo.list_all(conn)
    assert len(rows) == 2
    assert rows[0]["uuid"] == "b"  # ordered by trashed_at DESC


def test_delete(conn):
    trash_repo.upsert(
        conn, uuid="a", kind="project", original_path="a", trashed_at="2026-12-07"
    )
    trash_repo.delete(conn, "a")
    assert trash_repo.get(conn, "a") is None