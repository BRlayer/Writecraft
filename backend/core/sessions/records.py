"""Streaks and records computed from activity_daily / writing_sessions.

All queries are on-demand (no caching). With thousands of sessions this is
fast; caching arrives in Etapa 4 if needed.
"""

from __future__ import annotations

import sqlite3
from dataclasses import dataclass
from datetime import date, timedelta

from backend.database.repositories import activity as activity_repo


@dataclass
class StreakInfo:
    current: int
    best: int


@dataclass
class Records:
    words_in_a_day: int
    words_in_a_session: int
    best_streak: int


def _to_date(s: str) -> date:
    return date.fromisoformat(s)


def _iter_consecutive_days(dates_asc: list[date]) -> list[int]:
    """Turn a sorted list of dates into run-lengths of consecutive days."""
    if not dates_asc:
        return []
    runs: list[int] = []
    current_run = 1
    for prev, curr in zip(dates_asc, dates_asc[1:], strict=False):
        if (curr - prev).days == 1:
            current_run += 1
        else:
            runs.append(current_run)
            current_run = 1
    runs.append(current_run)
    return runs


def compute_streak(conn: sqlite3.Connection, today: date | None = None) -> StreakInfo:
    """Current and best streak of consecutive active days.

    A day is "active" if activity_daily.sessions_count > 0.

    Current streak:
      - If today is active, count consecutive days ending today.
      - Else if yesterday is active, count consecutive days ending yesterday.
      - Else 0.
    """
    today = today or date.today()
    active_dates = [_to_date(d) for d in activity_repo.active_dates(conn)]
    if not active_dates:
        return StreakInfo(current=0, best=0)

    runs = _iter_consecutive_days(active_dates)
    best = max(runs) if runs else 0

    # Current streak: walk back from today (or yesterday if today inactive).
    date_set = set(active_dates)
    anchor = today
    if anchor not in date_set:
        anchor = today - timedelta(days=1)
        if anchor not in date_set:
            return StreakInfo(current=0, best=best)

    current = 0
    cursor = anchor
    while cursor in date_set:
        current += 1
        cursor -= timedelta(days=1)

    return StreakInfo(current=current, best=best)


def compute_records(conn: sqlite3.Connection) -> Records:
    streak = compute_streak(conn)
    return Records(
        words_in_a_day=activity_repo.max_net_words(conn),
        words_in_a_session=activity_repo.max_session_net_words(conn),
        best_streak=streak.best,
    )


def weekly_activity(
    conn: sqlite3.Connection, days: int = 7, today: date | None = None
) -> list[dict]:
    """Last N days (today included), with zeros for missing days.

    Returns a list of {date, net_words, active_seconds, sessions_count}
    ordered oldest -> newest, always length == days.
    """
    today = today or date.today()
    start = today - timedelta(days=days - 1)
    existing = {
        row["date"]: row
        for row in activity_repo.get_range(
            conn, start.isoformat(), (today + timedelta(days=1)).isoformat()
        )
    }

    result = []
    cursor = start
    while cursor <= today:
        key = cursor.isoformat()
        row = existing.get(key)
        result.append(
            {
                "date": key,
                "net_words": row["net_words"] if row else 0,
                "active_seconds": row["active_seconds"] if row else 0,
                "sessions_count": row["sessions_count"] if row else 0,
            }
        )
        cursor += timedelta(days=1)
    return result