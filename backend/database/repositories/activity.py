"""SQL access for activity_daily."""

from __future__ import annotations

import sqlite3
from typing import Any


def get(conn: sqlite3.Connection, date: str) -> dict[str, Any] | None:
    row = conn.execute(
        "SELECT * FROM activity_daily WHERE date = ?", (date,)
    ).fetchone()
    return dict(row) if row else None


def get_range(
    conn: sqlite3.Connection, start_date: str, end_date: str
) -> list[dict[str, Any]]:
    """Rows for dates in [start_date, end_date), ordered ascending."""
    rows = conn.execute(
        "SELECT * FROM activity_daily WHERE date >= ? AND date < ? ORDER BY date",
        (start_date, end_date),
    ).fetchall()
    return [dict(r) for r in rows]


def get_recent(conn: sqlite3.Connection, days: int) -> list[dict[str, Any]]:
    """Last N days of activity, newest first. Missing days are absent."""
    rows = conn.execute(
        "SELECT * FROM activity_daily ORDER BY date DESC LIMIT ?", (days,)
    ).fetchall()
    return [dict(r) for r in rows]


def active_dates(conn: sqlite3.Connection) -> list[str]:
    """All dates with at least one session (sessions_count > 0), ascending."""
    rows = conn.execute(
        "SELECT date FROM activity_daily WHERE sessions_count > 0 ORDER BY date"
    ).fetchall()
    return [r["date"] for r in rows]


def totals(conn: sqlite3.Connection) -> dict[str, int]:
    row = conn.execute(
        """
        SELECT
          COALESCE(SUM(CASE WHEN net_words > 0 THEN net_words ELSE 0 END), 0) AS total_words_written,
          COALESCE(SUM(active_seconds), 0) AS total_active_seconds,
          COALESCE(SUM(sessions_count), 0) AS total_sessions,
          COUNT(*) AS total_active_days
        FROM activity_daily
        WHERE sessions_count > 0
        """
    ).fetchone()
    return dict(row) if row else {
        "total_words_written": 0,
        "total_active_seconds": 0,
        "total_sessions": 0,
        "total_active_days": 0,
    }


def max_net_words(conn: sqlite3.Connection) -> int:
    row = conn.execute(
        "SELECT COALESCE(MAX(net_words), 0) AS m FROM activity_daily"
    ).fetchone()
    return row["m"] if row else 0


def max_session_net_words(conn: sqlite3.Connection) -> int:
    row = conn.execute(
        "SELECT COALESCE(MAX(net_words), 0) AS m FROM writing_sessions WHERE ended_at IS NOT NULL"
    ).fetchone()
    return row["m"] if row else 0