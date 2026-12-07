"""Tests for the challenges engine."""

from __future__ import annotations

import pytest

from backend.core.gamification import challenges as ch_mod
from backend.database.connection import get_connection, init_db
from backend.database.repositories import gamification as gam_repo


@pytest.fixture
def conn(tmp_path):
    db = tmp_path / "test.db"
    init_db(db)
    c = get_connection(db)
    yield c
    c.close()


def test_catalog_loads():
    catalog = ch_mod._load_catalog()
    assert len(catalog["daily"]) >= 10
    assert len(catalog["weekly"]) >= 8


def test_ensure_creates_daily_and_weekly(conn):
    ch_mod.ensure_active_challenges(conn)
    daily = gam_repo.get_active(conn, "daily")
    weekly = gam_repo.get_active(conn, "weekly")
    assert daily is not None
    assert weekly is not None
    assert daily["type"] == "daily"
    assert weekly["type"] == "weekly"


def test_ensure_is_idempotent(conn):
    ch_mod.ensure_active_challenges(conn)
    daily1 = gam_repo.get_active(conn, "daily")
    ch_mod.ensure_active_challenges(conn)
    daily2 = gam_repo.get_active(conn, "daily")
    assert daily1["id"] == daily2["id"]


def test_evaluate_completes_daily_goal(conn):
    ch_mod.ensure_active_challenges(conn)
    # Seed enough words for any daily goal.
    conn.execute(
        """
        INSERT INTO activity_daily
          (date, words_written, words_deleted, net_words, active_seconds, sessions_count)
        VALUES (?, 2000, 0, 2000, 7200, 5)
        """,
        (__import__("datetime").date.today().isoformat(),),
    )
    completed = ch_mod.evaluate_active(conn)
    assert len(completed) >= 1
    assert gam_repo.get_active(conn, "daily") is None


def test_reroll_requires_ip(conn):
    ch_mod.ensure_active_challenges(conn)
    with pytest.raises(ValueError, match="Insufficient IP"):
        ch_mod.reroll(conn, "daily")