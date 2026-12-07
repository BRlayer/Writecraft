"""Tests for the migration runner.

These tests are storage-focused: they ensure the DB can be built from scratch,
is idempotent on re-run, and exposes the expected tables/indexes.
"""

from __future__ import annotations

import sqlite3

import pytest

from backend.database.connection import get_connection, init_db
from backend.database.migrations import apply_pending_migrations


@pytest.fixture
def db_path(tmp_path):
    return tmp_path / "test.db"


def test_init_creates_schema(db_path):
    init_db(db_path)

    conn = get_connection(db_path)
    try:
        tables = {
            row["name"]
            for row in conn.execute(
                "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name"
            )
        }
    finally:
        conn.close()

    assert {
        "schema_migrations",
        "projects",
        "documents",
        "writing_sessions",
        "activity_daily",
        "trash",
        "app_meta",
    } <= tables


def test_init_is_idempotent(db_path):
    init_db(db_path)
    init_db(db_path)  # second run must not raise or duplicate migrations

    conn = get_connection(db_path)
    try:
        count = conn.execute(
            "SELECT COUNT(*) AS c FROM schema_migrations WHERE version = 1"
        ).fetchone()["c"]
    finally:
        conn.close()

    assert count == 1


def test_expected_indexes_exist(db_path):
    init_db(db_path)

    conn = get_connection(db_path)
    try:
        indexes = {
            row["name"]
            for row in conn.execute(
                "SELECT name FROM sqlite_master WHERE type = 'index' AND name LIKE 'idx_%'"
            )
        }
    finally:
        conn.close()

    assert {
        "idx_projects_status",
        "idx_documents_project",
        "idx_sessions_started",
        "idx_sessions_project",
    } <= indexes


def test_foreign_keys_enforced(db_path):
    init_db(db_path)

    conn = get_connection(db_path)
    try:
        with pytest.raises(sqlite3.IntegrityError):
            conn.execute(
                """
                INSERT INTO documents
                  (uuid, project_uuid, path, title, created_at, updated_at)
                VALUES
                  ('doc-1', 'nonexistent-project', 'a.md', 'A', 'x', 'x')
                """
            )
    finally:
        conn.close()

def test_apply_pending_migrations_returns_applied(db_path):
    conn = get_connection(db_path)
    try:
        applied = apply_pending_migrations(conn)
        assert len(applied) >= 2
        assert 1 in applied
        assert 2 in applied

        applied_again = apply_pending_migrations(conn)
        assert applied_again == []
    finally:
        conn.close()