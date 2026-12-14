"""SQL access for writing_sessions."""

from __future__ import annotations

import sqlite3
from typing import Any


def create(
    conn: sqlite3.Connection,
    *,
    project_uuid: str,
    document_uuid: str,
    started_at: str,
    words_before: int,
) -> int:
    cur = conn.execute(
        """
        INSERT INTO writing_sessions
          (project_uuid, document_uuid, started_at, ended_at,
           active_seconds, words_before, words_after, net_words)
        VALUES (?, ?, ?, NULL, 0, ?, 0, 0)
        """,
        (project_uuid, document_uuid, started_at, words_before),
    )
    return cur.lastrowid


def get(conn: sqlite3.Connection, session_id: int) -> dict[str, Any] | None:
    row = conn.execute(
        "SELECT * FROM writing_sessions WHERE id = ?", (session_id,)
    ).fetchone()
    return dict(row) if row else None


def get_active_for_document(
    conn: sqlite3.Connection, document_uuid: str
) -> dict[str, Any] | None:
    row = conn.execute(
        "SELECT * FROM writing_sessions WHERE document_uuid = ? AND ended_at IS NULL "
        "ORDER BY id DESC LIMIT 1",
        (document_uuid,),
    ).fetchone()
    return dict(row) if row else None


def list_active(conn: sqlite3.Connection) -> list[dict[str, Any]]:
    rows = conn.execute(
        "SELECT * FROM writing_sessions WHERE ended_at IS NULL"
    ).fetchall()
    return [dict(r) for r in rows]


def heartbeat(
    conn: sqlite3.Connection, session_id: int, *, active_seconds_delta: int
) -> None:
    conn.execute(
        "UPDATE writing_sessions SET active_seconds = active_seconds + ? WHERE id = ?",
        (active_seconds_delta, session_id),
    )


def close(
    conn: sqlite3.Connection,
    session_id: int,
    *,
    ended_at: str,
    words_after: int,
    net_words: int,
) -> None:
    conn.execute(
        "UPDATE writing_sessions SET ended_at = ?, words_after = ?, net_words = ? "
        "WHERE id = ?",
        (ended_at, words_after, net_words, session_id),
    )


def list_closed_in_range(
    conn: sqlite3.Connection, start_date: str, end_date: str
) -> list[dict[str, Any]]:
    """List closed sessions whose started_at falls in [start_date, end_date)."""
    rows = conn.execute(
        "SELECT * FROM writing_sessions "
        "WHERE ended_at IS NOT NULL AND started_at >= ? AND started_at < ? "
        "ORDER BY started_at",
        (start_date, end_date),
    ).fetchall()
    return [dict(r) for r in rows]


def list_recent_closed(
    conn: sqlite3.Connection, limit: int = 10
) -> list[dict[str, Any]]:
    rows = conn.execute(
        "SELECT * FROM writing_sessions WHERE ended_at IS NOT NULL "
        "ORDER BY started_at DESC LIMIT ?",
        (limit,),
    ).fetchall()
    return [dict(r) for r in rows]


def count_closed(conn: sqlite3.Connection) -> int:
    row = conn.execute(
        "SELECT COUNT(*) AS c FROM writing_sessions WHERE ended_at IS NOT NULL"
    ).fetchone()
    return row["c"] if row else 0


def avg_duration_seconds(conn: sqlite3.Connection) -> float:
    """Average active_seconds per closed session, or 0."""
    row = conn.execute(
        "SELECT COALESCE(AVG(active_seconds), 0) AS a "
        "FROM writing_sessions WHERE ended_at IS NOT NULL"
    ).fetchone()
    return float(row["a"]) if row else 0.0


def avg_net_words(conn: sqlite3.Connection) -> float:
    """Average net_words per closed session, or 0."""
    row = conn.execute(
        "SELECT COALESCE(AVG(net_words), 0) AS a "
        "FROM writing_sessions WHERE ended_at IS NOT NULL"
    ).fetchone()
    return float(row["a"]) if row else 0.0

def update_progress(
    conn: sqlite3.Connection,
    session_id: int,
    *,
    words_after: int,
    net_words: int,
) -> None:
    conn.execute(
        "UPDATE writing_sessions SET words_after = ?, net_words = ? "
        "WHERE id = ? AND ended_at IS NULL",
        (words_after, net_words, session_id),
    )