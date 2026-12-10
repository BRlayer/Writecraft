"""SQL access for the relationships table."""

from __future__ import annotations

import sqlite3
from typing import Any


def insert(
    conn: sqlite3.Connection,
    *,
    id: str,
    project_uuid: str,
    from_character_id: str,
    to_character_id: str,
    kind: str,
    description: str,
    bidirectional: int,
    created_at: str,
    updated_at: str,
) -> None:
    conn.execute(
        """
        INSERT INTO relationships
          (id, project_uuid, from_character_id, to_character_id, kind,
           description, bidirectional, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            id, project_uuid, from_character_id, to_character_id, kind,
            description, bidirectional, created_at, updated_at,
        ),
    )


def get(conn: sqlite3.Connection, relationship_id: str) -> dict[str, Any] | None:
    row = conn.execute(
        "SELECT * FROM relationships WHERE id = ?", (relationship_id,)
    ).fetchone()
    return dict(row) if row else None


def list_by_project(
    conn: sqlite3.Connection, project_uuid: str
) -> list[dict[str, Any]]:
    rows = conn.execute(
        "SELECT * FROM relationships WHERE project_uuid = ? "
        "ORDER BY created_at",
        (project_uuid,),
    ).fetchall()
    return [dict(r) for r in rows]


def update(
    conn: sqlite3.Connection,
    relationship_id: str,
    *,
    kind: str | None = None,
    description: str | None = None,
    bidirectional: int | None = None,
    updated_at: str,
) -> None:
    fields = ["updated_at = ?"]
    params: list[Any] = [updated_at]
    if kind is not None:
        fields.append("kind = ?")
        params.append(kind)
    if description is not None:
        fields.append("description = ?")
        params.append(description)
    if bidirectional is not None:
        fields.append("bidirectional = ?")
        params.append(bidirectional)
    params.append(relationship_id)
    conn.execute(
        f"UPDATE relationships SET {', '.join(fields)} WHERE id = ?",
        tuple(params),
    )


def delete(conn: sqlite3.Connection, relationship_id: str) -> None:
    conn.execute("DELETE FROM relationships WHERE id = ?", (relationship_id,))