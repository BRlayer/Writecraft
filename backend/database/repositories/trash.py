"""SQL access for the trash table."""

from __future__ import annotations

import sqlite3
from typing import Any


def upsert(
    conn: sqlite3.Connection,
    *,
    uuid: str,
    kind: str,
    original_path: str,
    trashed_at: str,
) -> None:
    conn.execute(
        """
        INSERT INTO trash (uuid, kind, original_path, trashed_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(uuid) DO UPDATE SET
          kind = excluded.kind,
          original_path = excluded.original_path,
          trashed_at = excluded.trashed_at
        """,
        (uuid, kind, original_path, trashed_at),
    )


def get(conn: sqlite3.Connection, uuid: str) -> dict[str, Any] | None:
    row = conn.execute("SELECT * FROM trash WHERE uuid = ?", (uuid,)).fetchone()
    return dict(row) if row else None


def list_all(conn: sqlite3.Connection) -> list[dict[str, Any]]:
    rows = conn.execute("SELECT * FROM trash ORDER BY trashed_at DESC").fetchall()
    return [dict(r) for r in rows]


def delete(conn: sqlite3.Connection, uuid: str) -> None:
    conn.execute("DELETE FROM trash WHERE uuid = ?", (uuid,))