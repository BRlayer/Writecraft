"""SQL access for the locations table."""

from __future__ import annotations

import sqlite3
from typing import Any


def insert(
    conn: sqlite3.Connection,
    *,
    id: str,
    project_uuid: str,
    name: str,
    kind: str,
    description: str,
    parent_location_id: str | None,
    notes: str | None,
    created_at: str,
    updated_at: str,
) -> None:
    conn.execute(
        """
        INSERT INTO locations
          (id, project_uuid, name, kind, description, parent_location_id,
           notes, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            id, project_uuid, name, kind, description, parent_location_id,
            notes, created_at, updated_at,
        ),
    )


def get(conn: sqlite3.Connection, location_id: str) -> dict[str, Any] | None:
    row = conn.execute(
        "SELECT * FROM locations WHERE id = ?", (location_id,)
    ).fetchone()
    return dict(row) if row else None


def list_by_project(
    conn: sqlite3.Connection, project_uuid: str
) -> list[dict[str, Any]]:
    rows = conn.execute(
        "SELECT * FROM locations WHERE project_uuid = ? ORDER BY name",
        (project_uuid,),
    ).fetchall()
    return [dict(r) for r in rows]


def update(
    conn: sqlite3.Connection,
    location_id: str,
    *,
    name: str | None = None,
    kind: str | None = None,
    description: str | None = None,
    parent_location_id: str | None = None,
    notes: str | None = None,
    clear_parent: bool = False,
    updated_at: str,
) -> None:
    fields = ["updated_at = ?"]
    params: list[Any] = [updated_at]
    if name is not None:
        fields.append("name = ?")
        params.append(name)
    if kind is not None:
        fields.append("kind = ?")
        params.append(kind)
    if description is not None:
        fields.append("description = ?")
        params.append(description)
    if parent_location_id is not None:
        fields.append("parent_location_id = ?")
        params.append(parent_location_id)
    elif clear_parent:
        fields.append("parent_location_id = NULL")
    if notes is not None:
        fields.append("notes = ?")
        params.append(notes)
    params.append(location_id)
    conn.execute(
        f"UPDATE locations SET {', '.join(fields)} WHERE id = ?",
        tuple(params),
    )


def delete(conn: sqlite3.Connection, location_id: str) -> None:
    # Detach children first so they don't point to a missing parent.
    conn.execute(
        "UPDATE locations SET parent_location_id = NULL WHERE parent_location_id = ?",
        (location_id,),
    )
    conn.execute("DELETE FROM locations WHERE id = ?", (location_id,))