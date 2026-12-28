"""SQL access for the rules tables (rules, rule_characters, rule_tags)."""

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
    category: str,
    scope: str,
    scope_uuid: str | None,
    consequence: str,
    status_note: str,
    exception_of: str | None,
    active: int,
    created_at: str,
    updated_at: str,
) -> None:
    conn.execute(
        """
        INSERT INTO rules
          (id, project_uuid, title, description, category, scope, scope_uuid,
           consequence, status_note, exception_of, active, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            id, project_uuid, title, description, category, scope, scope_uuid,
            consequence, status_note, exception_of, active, created_at, updated_at,
        ),
    )


def get(conn: sqlite3.Connection, rule_id: str) -> dict[str, Any] | None:
    row = conn.execute("SELECT * FROM rules WHERE id = ?", (rule_id,)).fetchone()
    return dict(row) if row else None


def list_by_project(
    conn: sqlite3.Connection,
    project_uuid: str,
    *,
    category: str | None = None,
    scope: str | None = None,
    active: int | None = None,
) -> list[dict[str, Any]]:
    clauses = ["project_uuid = ?"]
    params: list[Any] = [project_uuid]
    if category is not None:
        clauses.append("category = ?")
        params.append(category)
    if scope is not None:
        clauses.append("scope = ?")
        params.append(scope)
    if active is not None:
        clauses.append("active = ?")
        params.append(active)
    where = " AND ".join(clauses)
    rows = conn.execute(
        f"SELECT * FROM rules WHERE {where} ORDER BY title",
        tuple(params),
    ).fetchall()
    return [dict(r) for r in rows]


def update(
    conn: sqlite3.Connection,
    rule_id: str,
    *,
    title: str | None = None,
    description: str | None = None,
    category: str | None = None,
    scope: str | None = None,
    scope_uuid: str | None = None,
    consequence: str | None = None,
    status_note: str | None = None,
    exception_of: str | None = None,
    active: int | None = None,
    clear_scope_uuid: bool = False,
    clear_exception_of: bool = False,
    updated_at: str,
) -> None:
    fields = ["updated_at = ?"]
    params: list[Any] = [updated_at]
    for field, value in [
        ("title", title),
        ("description", description),
        ("category", category),
        ("scope", scope),
        ("consequence", consequence),
        ("status_note", status_note),
        ("active", active),
    ]:
        if value is not None:
            fields.append(f"{field} = ?")
            params.append(value)
    if scope_uuid is not None:
        fields.append("scope_uuid = ?")
        params.append(scope_uuid)
    elif clear_scope_uuid:
        fields.append("scope_uuid = NULL")
    if exception_of is not None:
        fields.append("exception_of = ?")
        params.append(exception_of)
    elif clear_exception_of:
        fields.append("exception_of = NULL")
    params.append(rule_id)
    conn.execute(
        f"UPDATE rules SET {', '.join(fields)} WHERE id = ?",
        tuple(params),
    )


def delete(conn: sqlite3.Connection, rule_id: str) -> None:
    # CASCADE on rule_characters and rule_tags handles the join rows.
    conn.execute("DELETE FROM rules WHERE id = ?", (rule_id,))


# ---------- rule_characters ----------


def set_characters(conn: sqlite3.Connection, rule_id: str, character_ids: list[str]) -> None:
    conn.execute("DELETE FROM rule_characters WHERE rule_id = ?", (rule_id,))
    for cid in character_ids:
        conn.execute(
            "INSERT OR IGNORE INTO rule_characters (rule_id, character_id) VALUES (?, ?)",
            (rule_id, cid),
        )


def get_characters(conn: sqlite3.Connection, rule_id: str) -> list[str]:
    rows = conn.execute(
        "SELECT character_id FROM rule_characters WHERE rule_id = ?", (rule_id,)
    ).fetchall()
    return [r["character_id"] for r in rows]


def list_rules_for_character(conn: sqlite3.Connection, character_id: str) -> list[dict[str, Any]]:
    rows = conn.execute(
        """
        SELECT r.* FROM rules r
        JOIN rule_characters rc ON rc.rule_id = r.id
        WHERE rc.character_id = ?
        ORDER BY r.title
        """,
        (character_id,),
    ).fetchall()
    return [dict(r) for r in rows]


# ---------- rule_tags ----------


def set_tags(conn: sqlite3.Connection, rule_id: str, tags: list[str]) -> None:
    conn.execute("DELETE FROM rule_tags WHERE rule_id = ?", (rule_id,))
    for t in tags:
        conn.execute(
            "INSERT OR IGNORE INTO rule_tags (rule_id, tag) VALUES (?, ?)",
            (rule_id, t),
        )


def get_tags(conn: sqlite3.Connection, rule_id: str) -> list[str]:
    rows = conn.execute(
        "SELECT tag FROM rule_tags WHERE rule_id = ? ORDER BY tag", (rule_id,)
    ).fetchall()
    return [r["tag"] for r in rows]