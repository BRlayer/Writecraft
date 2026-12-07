"""Tests for streaks and records."""

from __future__ import annotations

from datetime import date

import pytest

from backend.core.sessions import records
from backend.database.connection import get_connection, init_db


@pytest.fixture
def conn(tmp_path):
    db = tmp_path / "test.db"
    init_db(db)
    c = get_connection(db)
    yield c
    c.close()


def _insert(conn, date_str, net=0, sessions=1):
    conn.execute(
        """
        INSERT INTO activity_daily
          (date, words_written, words_deleted, net_words, active_seconds, sessions_count)
        VALUES (?, ?, 0, ?, 0, ?)
        """,
        (date_str, max(net, 0), net, sessions),
    )


def test_streak_empty(conn):
    info = records.compute_streak(conn, today=date(2026, 12, 7))
    assert info.current == 0
    assert info.best == 0


def test_streak_consecutive(conn):
    _insert(conn, "2026-12-05", net=100)
    _insert(conn, "2026-12-06", net=50)
    _insert(conn, "2026-12-07", net=80)

    info = records.compute_streak(conn, today=date(2026, 12, 7))
    assert info.current == 3
    assert info.best == 3


def test_streak_gap(conn):
    _insert(conn, "2026-12-01", net=100)
    _insert(conn, "2026-12-02", net=100)
    _insert(conn, "2026-12-05", net=100)
    _insert(conn, "2026-12-06", net=100)
    _insert(conn, "2026-12-07", net=100)

    info = records.compute_streak(conn, today=date(2026, 12, 7))
    assert info.current == 3
    assert info.best == 3


def test_streak_current_alive_if_yesterday_active(conn):
    _insert(conn, "2026-12-05", net=100)
    _insert(conn, "2026-12-06", net=100)
    # Today (07) not active yet.

    info = records.compute_streak(conn, today=date(2026, 12, 7))
    assert info.current == 2


def test_streak_current_dead_if_gap(conn):
    _insert(conn, "2026-12-04", net=100)
    _insert(conn, "2026-12-05", net=100)
    # 06 and 07 inactive.

    info = records.compute_streak(conn, today=date(2026, 12, 7))
    assert info.current == 0
    assert info.best == 2


def test_records(conn):
    _insert(conn, "2026-12-01", net=100)
    _insert(conn, "2026-12-02", net=300)
    _insert(conn, "2026-12-03", net=50)

    r = records.compute_records(conn)
    assert r.words_in_a_day == 300
    assert r.best_streak == 3


def test_weekly_activity_pads_missing_days(conn):
    _insert(conn, "2026-12-05", net=100)
    _insert(conn, "2026-12-07", net=80)

    week = records.weekly_activity(conn, days=7, today=date(2026, 12, 7))
    assert len(week) == 7
    assert week[0]["date"] == "2026-12-01"
    assert week[-1]["date"] == "2026-12-07"
    by_date = {d["date"]: d for d in week}
    assert by_date["2026-12-05"]["net_words"] == 100
    assert by_date["2026-12-06"]["net_words"] == 0
    assert by_date["2026-12-07"]["net_words"] == 80

def test_compute_averages_empty(conn):
    avg = records.compute_averages(conn)
    assert avg.words_per_active_day == 0
    assert avg.words_per_session == 0
    assert avg.seconds_per_session == 0


def test_compute_averages_with_data(conn):
    _insert(conn, "2026-12-01", net=100, sessions=1)
    _insert(conn, "2026-12-02", net=50, sessions=1)
    avg = records.compute_averages(conn)
    assert avg.words_per_active_day > 0


def test_monthly_history_pads(conn):
    history = records.monthly_history(conn, months=6)
    assert len(history) == 6
    assert all("month" in m for m in history)
    assert all("net_words" in m for m in history)


def test_monthly_history_with_data(conn):
    from datetime import date
    today = date.today()
    _insert(conn, today.isoformat(), net=100)
    history = records.monthly_history(conn, months=6)
    current = today.strftime("%Y-%m")
    entry = next(m for m in history if m["month"] == current)
    assert entry["net_words"] == 100