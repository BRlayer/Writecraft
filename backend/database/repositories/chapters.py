"""SQL access for the chapters table."""

from __future__ import annotations

import sqlite3
from typing import Any


def insert(
    conn: sqlite3.Connection,
    *,
    id: str,
    project_uuid: str,
    title: str,
    summary: str,
    order_index: int,
    document_uuid: str | None,
    created_at: str,
    updated_at: str,
) -> None:
    conn.execute(
        """
        INSERT INTO chapters
          (id, project_uuid, title, summary, order_index, document_uuid,
           created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (id, project_uuid, title, summary, order_index, document_uuid,
         created_at, updated_at),
    )


def get(conn: sqlite3.Connection, chapter_id: str) -> dict[str, Any] | None:
    row = conn.execute(
        "SELECT * FROM chapters WHERE id = ?", (chapter_id,)
    ).fetchone()
    return dict(row) if row else None


def list_by_project(
    conn: sqlite3.Connection, project_uuid: str
) -> list[dict[str, Any]]:
    rows = conn.execute(
        "SELECT * FROM chapters WHERE project_uuid = ? ORDER BY order_index, created_at",
        (project_uuid,),
    ).fetchall()
    return [dict(r) for r in rows]


def update(
    conn: sqlite3.Connection,
    chapter_id: str,
    *,
    title: str | None = None,
    summary: str | None = None,
    order_index: int | None = None,
    document_uuid: str | None = None,
    clear_document: bool = False,
    updated_at: str,
) -> None:
    fields = ["updated_at = ?"]
    params: list[Any] = [updated_at]
    if title is not None:
        fields.append("title = ?")
        params.append(title)
    if summary is not None:
        fields.append("summary = ?")
        params.append(summary)
    if order_index is not None:
        fields.append("order_index = ?")
        params.append(order_index)
    if document_uuid is not None:
        fields.append("document_uuid = ?")
        params.append(document_uuid)
    elif clear_document:
        fields.append("document_uuid = NULL")
    params.append(chapter_id)
    conn.execute(
        f"UPDATE chapters SET {', '.join(fields)} WHERE id = ?",
        tuple(params),
    )


def delete(conn: sqlite3.Connection, chapter_id: str) -> None:
    conn.execute("DELETE FROM chapters WHERE id = ?", (chapter_id,))