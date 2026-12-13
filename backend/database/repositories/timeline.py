"""SQL access for the timeline_events table."""

from __future__ import annotations

import sqlite3
from typing import Any


def insert(
    conn: sqlite3.Connection,
    *,
    id: str,
    project_uuid: str,
    title: str,
    description: str,
    when_text: str | None,
    order_index: int,
    created_at: str,
    updated_at: str,
) -> None:
    conn.execute(
        """
        INSERT INTO timeline_events
          (id, project_uuid, title, description, when_text, order_index,
           created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (id, project_uuid, title, description, when_text, order_index,
         created_at, updated_at),
    )


def get(conn: sqlite3.Connection, event_id: str) -> dict[str, Any] | None:
    row = conn.execute(
        "SELECT * FROM timeline_events WHERE id = ?", (event_id,)
    ).fetchone()
    return dict(row) if row else None


def list_by_project(
    conn: sqlite3.Connection, project_uuid: str
) -> list[dict[str, Any]]:
    rows = conn.execute(
        "SELECT * FROM timeline_events WHERE project_uuid = ? "
        "ORDER BY order_index, created_at",
        (project_uuid,),
    ).fetchall()
    return [dict(r) for r in rows]


def update(
    conn: sqlite3.Connection,
    event_id: str,
    *,
    title: str | None = None,
    description: str | None = None,
    when_text: str | None = None,
    order_index: int | None = None,
    updated_at: str,
) -> None:
    fields = ["updated_at = ?"]
    params: list[Any] = [updated_at]
    if title is not None:
        fields.append("title = ?")
        params.append(title)
    if description is not None:
        fields.append("description = ?")
        params.append(description)
    if when_text is not None:
        fields.append("when_text = ?")
        params.append(when_text)
    if order_index is not None:
        fields.append("order_index = ?")
        params.append(order_index)
    params.append(event_id)
    conn.execute(
        f"UPDATE timeline_events SET {', '.join(fields)} WHERE id = ?",
        tuple(params),
    )


def delete(conn: sqlite3.Connection, event_id: str) -> None:
    conn.execute("DELETE FROM timeline_events WHERE id = ?", (event_id,))