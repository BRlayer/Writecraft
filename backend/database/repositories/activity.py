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

def first_active_date(conn: sqlite3.Connection) -> str | None:
    """Earliest date with at least one session, or None."""
    row = conn.execute(
        "SELECT MIN(date) AS d FROM activity_daily WHERE sessions_count > 0"
    ).fetchone()
    return row["d"] if row and row["d"] else None


def weekly_max(conn: sqlite3.Connection) -> int:
    """Max net_words in any ISO week (Mon-Sun)."""
    row = conn.execute(
        """
        SELECT COALESCE(MAX(week_total), 0) AS m FROM (
          SELECT SUM(net_words) AS week_total
          FROM activity_daily
          WHERE sessions_count > 0
          GROUP BY strftime('%Y-%W', date)
        )
        """
    ).fetchone()
    return row["m"] if row else 0


def monthly_history(conn: sqlite3.Connection, months: int = 12) -> list[dict[str, Any]]:
    """Last N months aggregated (oldest first). Missing months are zero-filled.

    Returns a list of {month: 'YYYY-MM', net_words, active_seconds, sessions_count, active_days}.
    """
    from datetime import date

    today = date.today()
    # Compute the N month keys ending at current month.
    keys: list[str] = []
    y, m = today.year, today.month
    for _ in range(months):
        keys.append(f"{y:04d}-{m:02d}")
        m -= 1
        if m == 0:
            m = 12
            y -= 1
    keys.reverse()

    rows = conn.execute(
        """
        SELECT
          strftime('%Y-%m', date) AS month,
          COALESCE(SUM(net_words), 0) AS net_words,
          COALESCE(SUM(active_seconds), 0) AS active_seconds,
          COALESCE(SUM(sessions_count), 0) AS sessions_count,
          COUNT(CASE WHEN sessions_count > 0 THEN 1 END) AS active_days
        FROM activity_daily
        WHERE date >= ?
        GROUP BY month
        """,
        (f"{keys[0]}-01",),
    ).fetchall()

    by_month = {r["month"]: dict(r) for r in rows}
    result: list[dict[str, Any]] = []
    for k in keys:
        if k in by_month:
            result.append(
                {
                    "month": k,
                    "net_words": by_month[k]["net_words"],
                    "active_seconds": by_month[k]["active_seconds"],
                    "sessions_count": by_month[k]["sessions_count"],
                    "active_days": by_month[k]["active_days"],
                }
            )
        else:
            result.append(
                {
                    "month": k,
                    "net_words": 0,
                    "active_seconds": 0,
                    "sessions_count": 0,
                    "active_days": 0,
                }
            )
    return result