"""SQL access for the ideas table."""

from __future__ import annotations

import json
import sqlite3
from typing import Any


def _row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
    d = dict(row)
    # tags stored as JSON string; decode for the API.
    try:
        d["tags"] = json.loads(d.get("tags") or "[]")
    except Exception:
        d["tags"] = []
    return d


def insert(
    conn: sqlite3.Connection,
    *,
    id: str,
    title: str,
    content: str,
    category: str,
    tags: list[str],
    status: str,
    project_uuid: str | None,
    created_at: str,
    updated_at: str,
) -> None:
    conn.execute(
        """
        INSERT INTO ideas
          (id, title, content, category, tags, status, project_uuid,
           document_uuid, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)
        """,
        (
            id,
            title,
            content,
            category,
            json.dumps(tags),
            status,
            project_uuid,
            created_at,
            updated_at,
        ),
    )


def get(conn: sqlite3.Connection, idea_id: str) -> dict[str, Any] | None:
    row = conn.execute("SELECT * FROM ideas WHERE id = ?", (idea_id,)).fetchone()
    return _row_to_dict(row) if row else None


def list_all(
    conn: sqlite3.Connection,
    *,
    status: str | None = None,
    category: str | None = None,
    project_uuid: str | None = None,
    tag: str | None = None,
    limit: int = 100,
) -> list[dict[str, Any]]:
    clauses = []
    params: list[Any] = []
    if status is not None:
        clauses.append("status = ?")
        params.append(status)
    if category is not None:
        clauses.append("category = ?")
        params.append(category)
    if project_uuid is not None:
        clauses.append("project_uuid = ?")
        params.append(project_uuid)
    if tag is not None:
        # Simple substring match in the JSON array. Good enough for v1.
        clauses.append("tags LIKE ?")
        params.append(f'%"{tag}"%')

    where = (" WHERE " + " AND ".join(clauses)) if clauses else ""
    params.append(limit)
    rows = conn.execute(
        f"SELECT * FROM ideas{where} ORDER BY updated_at DESC LIMIT ?",
        tuple(params),
    ).fetchall()
    return [_row_to_dict(r) for r in rows]


def update(
    conn: sqlite3.Connection,
    idea_id: str,
    *,
    title: str | None = None,
    content: str | None = None,
    category: str | None = None,
    tags: list[str] | None = None,
    status: str | None = None,
    project_uuid: str | None = None,
    document_uuid: str | None = None,
    updated_at: str,
) -> None:
    fields = ["updated_at = ?"]
    params: list[Any] = [updated_at]
    if title is not None:
        fields.append("title = ?")
        params.append(title)
    if content is not None:
        fields.append("content = ?")
        params.append(content)
    if category is not None:
        fields.append("category = ?")
        params.append(category)
    if tags is not None:
        fields.append("tags = ?")
        params.append(json.dumps(tags))
    if status is not None:
        fields.append("status = ?")
        params.append(status)
    if project_uuid is not None:
        fields.append("project_uuid = ?")
        params.append(project_uuid)
    if document_uuid is not None:
        fields.append("document_uuid = ?")
        params.append(document_uuid)
    params.append(idea_id)
    conn.execute(
        f"UPDATE ideas SET {', '.join(fields)} WHERE id = ?",
        tuple(params),
    )


def delete(conn: sqlite3.Connection, idea_id: str) -> None:
    conn.execute("DELETE FROM ideas WHERE id = ?", (idea_id,))


def count_by_status(conn: sqlite3.Connection) -> dict[str, int]:
    rows = conn.execute(
        "SELECT status, COUNT(*) AS c FROM ideas GROUP BY status"
    ).fetchall()
    return {r["status"]: r["c"] for r in rows}