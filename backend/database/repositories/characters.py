"""SQL access for the characters table."""

from __future__ import annotations

import sqlite3
from typing import Any


def insert(
    conn: sqlite3.Connection,
    *,
    id: str,
    project_uuid: str,
    name: str,
    role: str,
    description: str,
    age: str | None,
    appearance: str | None,
    motivation: str | None,
    background: str | None,
    notes: str | None,
    created_at: str,
    updated_at: str,
) -> None:
    conn.execute(
        """
        INSERT INTO characters
          (id, project_uuid, name, role, description, age, appearance,
           motivation, background, notes, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            id, project_uuid, name, role, description, age, appearance,
            motivation, background, notes, created_at, updated_at,
        ),
    )


def get(conn: sqlite3.Connection, character_id: str) -> dict[str, Any] | None:
    row = conn.execute(
        "SELECT * FROM characters WHERE id = ?", (character_id,)
    ).fetchone()
    return dict(row) if row else None


def list_by_project(
    conn: sqlite3.Connection,
    project_uuid: str,
    *,
    role: str | None = None,
) -> list[dict[str, Any]]:
    if role is not None:
        rows = conn.execute(
            "SELECT * FROM characters WHERE project_uuid = ? AND role = ? "
            "ORDER BY name",
            (project_uuid, role),
        ).fetchall()
    else:
        rows = conn.execute(
            "SELECT * FROM characters WHERE project_uuid = ? ORDER BY name",
            (project_uuid,),
        ).fetchall()
    return [dict(r) for r in rows]


def update(
    conn: sqlite3.Connection,
    character_id: str,
    *,
    name: str | None = None,
    role: str | None = None,
    description: str | None = None,
    age: str | None = None,
    appearance: str | None = None,
    motivation: str | None = None,
    background: str | None = None,
    notes: str | None = None,
    updated_at: str,
) -> None:
    fields = ["updated_at = ?"]
    params: list[Any] = [updated_at]
    for field, value in [
        ("name", name),
        ("role", role),
        ("description", description),
        ("age", age),
        ("appearance", appearance),
        ("motivation", motivation),
        ("background", background),
        ("notes", notes),
    ]:
        if value is not None:
            fields.append(f"{field} = ?")
            params.append(value)
    params.append(character_id)
    conn.execute(
        f"UPDATE characters SET {', '.join(fields)} WHERE id = ?",
        tuple(params),
    )


def delete(conn: sqlite3.Connection, character_id: str) -> None:
    conn.execute("DELETE FROM characters WHERE id = ?", (character_id,))