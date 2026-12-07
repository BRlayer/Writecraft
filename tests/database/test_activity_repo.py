"""Tests for the activity_daily repository."""

from __future__ import annotations

import pytest

from backend.database.connection import get_connection, init_db
from backend.database.repositories import activity as activity_repo


@pytest.fixture
def conn(tmp_path):
    db = tmp_path / "test.db"
    init_db(db)
    c = get_connection(db)
    yield c
    c.close()


def _insert(conn, date_str, net=0, active=0, sessions=1, written=None):
    conn.execute(
        """
        INSERT INTO activity_daily
          (date, words_written, words_deleted, net_words, active_seconds, sessions_count)
        VALUES (?, ?, 0, ?, ?, ?)
        """,
        (date_str, written if written is not None else max(net, 0), net, active, sessions),
    )


def test_get_and_range(conn):
    _insert(conn, "2026-12-01", net=100, active=1800)
    _insert(conn, "2026-12-02", net=50, active=900)
    _insert(conn, "2026-12-05", net=200, active=3600)

    assert activity_repo.get(conn, "2026-12-01")["net_words"] == 100
    rows = activity_repo.get_range(conn, "2026-12-01", "2026-12-06")
    assert [r["date"] for r in rows] == [
        "2026-12-01",
        "2026-12-02",
        "2026-12-05",
    ]


def test_active_dates(conn):
    _insert(conn, "2026-12-01", net=100)
    _insert(conn, "2026-12-03", net=0, sessions=1)
    _insert(conn, "2026-12-04", net=0, sessions=0)  # not active

    assert activity_repo.active_dates(conn) == ["2026-12-01", "2026-12-03"]


def test_totals(conn):
    _insert(conn, "2026-12-01", net=100, active=1800, sessions=1)
    _insert(conn, "2026-12-02", net=-10, active=600, sessions=1)
    _insert(conn, "2026-12-03", net=50, active=900, sessions=2)

    t = activity_repo.totals(conn)
    assert t["total_words_written"] == 150  # only positives
    assert t["total_active_seconds"] == 3300
    assert t["total_sessions"] == 4
    assert t["total_active_days"] == 3


def test_max_records(conn):
    _insert(conn, "2026-12-01", net=100)
    _insert(conn, "2026-12-02", net=300)
    _insert(conn, "2026-12-03", net=50)

    assert activity_repo.max_net_words(conn) == 300
    assert activity_repo.max_session_net_words(conn) == 0  # no sessions inserted