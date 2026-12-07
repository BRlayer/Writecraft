"""SQL access for the documents table."""

from __future__ import annotations

import sqlite3
from typing import Any


def upsert(
    conn: sqlite3.Connection,
    *,
    uuid: str,
    project_uuid: str,
    path: str,
    title: str,
    format: str,
    content_hash: str | None,
    word_count: int,
    created_at: str,
    updated_at: str,
) -> None:
    """Insert or update a document row (conflict on uuid)."""
    conn.execute(
        """
        INSERT INTO documents
          (uuid, project_uuid, path, title, format, content_hash,
           word_count, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(uuid) DO UPDATE SET
          project_uuid = excluded.project_uuid,
          path = excluded.path,
          title = excluded.title,
          format = excluded.format,
          content_hash = excluded.content_hash,
          word_count = excluded.word_count,
          updated_at = excluded.updated_at
        """,
        (
            uuid,
            project_uuid,
            path,
            title,
            format,
            content_hash,
            word_count,
            created_at,
            updated_at,
        ),
    )


def get(conn: sqlite3.Connection, uuid: str) -> dict[str, Any] | None:
    row = conn.execute("SELECT * FROM documents WHERE uuid = ?", (uuid,)).fetchone()
    return dict(row) if row else None


def list_by_project(conn: sqlite3.Connection, project_uuid: str) -> list[dict[str, Any]]:
    rows = conn.execute(
        "SELECT * FROM documents WHERE project_uuid = ? ORDER BY path",
        (project_uuid,),
    ).fetchall()
    return [dict(r) for r in rows]


def list_uuids_for_project(conn: sqlite3.Connection, project_uuid: str) -> set[str]:
    rows = conn.execute(
        "SELECT uuid FROM documents WHERE project_uuid = ?", (project_uuid,)
    ).fetchall()
    return {r["uuid"] for r in rows}


def delete(conn: sqlite3.Connection, uuid: str) -> None:
    conn.execute("DELETE FROM documents WHERE uuid = ?", (uuid,))

def list_recent(conn: sqlite3.Connection, limit: int = 10) -> list[dict[str, Any]]:
    """Most recently updated documents across all projects."""
    rows = conn.execute(
        "SELECT * FROM documents ORDER BY updated_at DESC LIMIT ?", (limit,)
    ).fetchall()
    return [dict(r) for r in rows]