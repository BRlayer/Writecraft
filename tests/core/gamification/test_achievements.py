"""Tests for the achievements engine."""

from __future__ import annotations

import pytest

from backend.core.gamification import achievements as ach_mod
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
    catalog = ach_mod.load_catalog()
    assert len(catalog) >= 20
    ids = {a.id for a in catalog}
    assert "first_word" in ids
    assert "words_10k" in ids
    assert "week_streak" in ids


def test_catalog_has_required_fields():
    for a in ach_mod.load_catalog():
        assert a.id
        assert a.title
        assert isinstance(a.ip_reward, int)
        assert a.condition.get("kind")


def test_evaluate_unlocks_first_word(conn):
    # Seed activity with some words.
    conn.execute(
        """
        INSERT INTO activity_daily
          (date, words_written, words_deleted, net_words, active_seconds, sessions_count)
        VALUES ('2026-12-07', 100, 0, 100, 600, 1)
        """
    )
    newly = ach_mod.evaluate_all(conn)
    assert "first_word" in newly
    assert gam_repo.is_unlocked(conn, "first_word")


def test_evaluate_is_idempotent(conn):
    conn.execute(
        """
        INSERT INTO activity_daily
          (date, words_written, words_deleted, net_words, active_seconds, sessions_count)
        VALUES ('2026-12-07', 100, 0, 100, 600, 1)
        """
    )
    first = ach_mod.evaluate_all(conn)
    second = ach_mod.evaluate_all(conn)
    assert "first_word" in first
    assert "first_word" not in second


def test_evaluate_awards_ip(conn):
    conn.execute(
        """
        INSERT INTO activity_daily
          (date, words_written, words_deleted, net_words, active_seconds, sessions_count)
        VALUES ('2026-12-07', 100, 0, 100, 600, 1)
        """
    )
    ach_mod.evaluate_all(conn)
    assert gam_repo.ip_balance(conn) > 0


def test_catalog_with_progress(conn):
    conn.execute(
        """
        INSERT INTO activity_daily
          (date, words_written, words_deleted, net_words, active_seconds, sessions_count)
        VALUES ('2026-12-07', 500, 0, 500, 600, 1)
        """
    )
    ach_mod.evaluate_all(conn)  # ← evalúa y desbloquea
    catalog = ach_mod.get_catalog_with_progress(conn)
    first_word = next(c for c in catalog if c["id"] == "first_word")
    assert first_word["unlocked"] is True
    assert first_word["progress"] >= 1

    words_10k = next(c for c in catalog if c["id"] == "words_10k")
    assert words_10k["unlocked"] is False
    assert words_10k["progress"] == 500
    assert words_10k["target"] == 10000