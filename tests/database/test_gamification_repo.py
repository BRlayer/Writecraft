"""Tests for the gamification repo."""

from __future__ import annotations

import pytest

from backend.database.connection import get_connection, init_db
from backend.database.repositories import gamification as gam_repo


@pytest.fixture
def conn(tmp_path):
    db = tmp_path / "test.db"
    init_db(db)
    c = get_connection(db)
    yield c
    c.close()


def test_defaults_present(conn):
    state = gam_repo.get_state(conn)
    assert state["enabled"] == "1"
    assert state["daily_goal_enabled"] == "1"

    goals = {g["id"]: g for g in gam_repo.list_goals(conn)}
    assert goals["daily_words"]["target"] == 300
    assert goals["weekly_words"]["target"] == 2000


def test_set_state(conn):
    gam_repo.set_state(conn, {"enabled": "0"})
    assert gam_repo.get_state(conn)["enabled"] == "0"


def test_ip_balance_empty(conn):
    summary = gam_repo.ip_summary(conn)
    assert summary == {"earned": 0, "spent": 0, "balance": 0}


def test_ip_balance_with_ledger(conn):
    gam_repo.add_ip(conn, amount=100, reason="test", metadata=None, created_at="2026-12-07T10:00:00+00:00")
    gam_repo.add_ip(conn, amount=-30, reason="spend", metadata=None, created_at="2026-12-07T11:00:00+00:00")
    assert gam_repo.ip_balance(conn) == 70
    summary = gam_repo.ip_summary(conn)
    assert summary["earned"] == 100
    assert summary["spent"] == 30
    assert summary["balance"] == 70


def test_achievements_unlock_idempotent(conn):
    gam_repo.unlock(conn, "first_word", unlocked_at="2026-12-07T10:00:00+00:00", ip=50)
    gam_repo.unlock(conn, "first_word", unlocked_at="2026-12-08T10:00:00+00:00", ip=50)
    unlocked = gam_repo.list_unlocked(conn)
    assert len(unlocked) == 1


def test_challenges_crud(conn):
    gam_repo.insert_active(
        conn, id="c1", type="daily", slug="write_300",
        title="Write 300", description=None,
        goal_kind="words", goal_value=300, difficulty="medium",
        ip_reward=25, started_at="2026-12-07", expires_at="2026-12-08",
    )
    active = gam_repo.get_active(conn, "daily")
    assert active["id"] == "c1"
    gam_repo.update_progress(conn, "c1", 150)
    assert gam_repo.get_active(conn, "daily")["progress"] == 150


def test_goals_set(conn):
    gam_repo.set_goal(conn, "daily_words", target=500, enabled=1)
    assert gam_repo.get_goal(conn, "daily_words")["target"] == 500


def test_notifications(conn):
    nid = gam_repo.add_notification(conn, kind="achievement", title="First Word", body=None, created_at="2026-12-07T10:00:00+00:00")
    assert nid > 0
    notifs = gam_repo.list_notifications(conn)
    assert len(notifs) == 1
    assert notifs[0]["read"] == 0
    gam_repo.mark_read(conn, nid)
    assert gam_repo.list_notifications(conn)[0]["read"] == 1