"""SQL access for the projects table.

Repositories are stateless functions; the caller passes a connection. This
makes it explicit which connection each operation uses (important with SQLite).
"""

from __future__ import annotations

import sqlite3
from typing import Any

from backend.storage.project_manifest import ProjectManifest


def insert(conn: sqlite3.Connection, manifest: ProjectManifest, path: str) -> None:
    """Insert or replace a project row (upsert on uuid)."""
    conn.execute(
        """
        INSERT INTO projects
          (uuid, name, type, template, status, path, word_goal, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(uuid) DO UPDATE SET
          name = excluded.name,
          type = excluded.type,
          template = excluded.template,
          status = excluded.status,
          path = excluded.path,
          word_goal = excluded.word_goal,
          updated_at = excluded.updated_at
        """,
        (
            manifest.id,
            manifest.name,
            manifest.type,
            manifest.template,
            manifest.status,
            path,
            manifest.settings.get("word_goal"),
            manifest.created_at,
            manifest.updated_at,
        ),
    )


def get(conn: sqlite3.Connection, uuid: str) -> dict[str, Any] | None:
    """Fetch a project row by uuid, or None."""
    row = conn.execute("SELECT * FROM projects WHERE uuid = ?", (uuid,)).fetchone()
    return dict(row) if row else None


def list_all(conn: sqlite3.Connection) -> list[dict[str, Any]]:
    """List all project rows ordered by name."""
    rows = conn.execute("SELECT * FROM projects ORDER BY name").fetchall()
    return [dict(r) for r in rows]


def list_uuids(conn: sqlite3.Connection) -> set[str]:
    """Set of all project uuids in the index."""
    rows = conn.execute("SELECT uuid FROM projects").fetchall()
    return {r["uuid"] for r in rows}


def delete(conn: sqlite3.Connection, uuid: str) -> None:
    """Delete a project row. Cascades to its documents (FK ON DELETE CASCADE)."""
    conn.execute("DELETE FROM projects WHERE uuid = ?", (uuid,))