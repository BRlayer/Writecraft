"""Gamification state and helpers.

4.3: state read/write, IP balance.
4.4: award/spend IP for first session of the day, daily goal, streak day,
     project completion, reroll, streak recovery.

The business rules for achievements and challenges live in 4.5.
"""

from __future__ import annotations

import sqlite3
from datetime import UTC, datetime

from backend.core.gamification import points
from backend.database.repositories import activity as activity_repo
from backend.database.repositories import gamification as gam_repo

# Known state keys. PATCH rejects unknown keys to avoid accidental garbage.
KNOWN_STATE_KEYS = {
    "enabled",
    "streaks_enabled",
    "achievements_enabled",
    "challenges_enabled",
    "ip_enabled",
    "daily_goal_enabled",
    "weekly_goal_enabled",
    "notifications_in_app",
    "notifications_desktop",
}

KNOWN_GOALS = {"daily_words", "weekly_words"}


def _now_iso() -> str:
    return datetime.now(UTC).isoformat()


def _today_key() -> str:
    return datetime.now(UTC).date().isoformat()


def _has_ledger_entry(conn: sqlite3.Connection, reason_prefix: str, date_key: str) -> bool:
    """True if a ledger entry with reason 'prefix:date' already exists."""
    full_reason = f"{reason_prefix}:{date_key}"
    row = conn.execute(
        "SELECT 1 FROM ink_points_ledger WHERE reason = ?", (full_reason,)
    ).fetchone()
    return row is not None


# ---------- State / goals (4.3) ----------


def get_full_state(conn: sqlite3.Connection) -> dict:
    """Return state + goals + ip summary, ready for the client."""
    state = gam_repo.get_state(conn)
    goals = {
        g["id"]: {"target": g["target"], "enabled": bool(g["enabled"])}
        for g in gam_repo.list_goals(conn)
    }
    ip = gam_repo.ip_summary(conn)
    return {"state": state, "goals": goals, "ip": ip}


def patch_state(conn: sqlite3.Connection, updates: dict[str, str]) -> dict:
    """Apply a partial update to gamification_state. Unknown keys are ignored."""
    filtered = {k: v for k, v in updates.items() if k in KNOWN_STATE_KEYS}
    if filtered:
        gam_repo.set_state(conn, filtered)
    return get_full_state(conn)


def patch_goal(conn: sqlite3.Connection, goal_id: str, *, target: int, enabled: bool) -> None:
    if goal_id not in KNOWN_GOALS:
        raise ValueError(f"Unknown goal: {goal_id}")
    gam_repo.set_goal(conn, goal_id, target=target, enabled=1 if enabled else 0)


# ---------- Awards (4.4) ----------


def award_first_session_of_day(conn: sqlite3.Connection) -> int:
    """Award +3 IP if this is the first session closed today. Idempotent per day."""
    date_key = _today_key()
    if _has_ledger_entry(conn, "first_session", date_key):
        return 0
    gam_repo.add_ip(
        conn,
        amount=points.FIRST_SESSION_OF_DAY_REWARD,
        reason=f"first_session:{date_key}",
        metadata=None,
        created_at=_now_iso(),
    )
    return points.FIRST_SESSION_OF_DAY_REWARD


def award_daily_goal(conn: sqlite3.Connection) -> int:
    """Award +10 IP if today's daily goal was reached. Idempotent per day."""
    date_key = _today_key()
    if _has_ledger_entry(conn, "daily_goal", date_key):
        return 0

    goal = gam_repo.get_goal(conn, "daily_words")
    if goal is None or not goal["enabled"]:
        return 0

    today_activity = activity_repo.get(conn, date_key)
    if today_activity is None or today_activity["net_words"] < goal["target"]:
        return 0

    gam_repo.add_ip(
        conn,
        amount=points.DAILY_GOAL_REWARD,
        reason=f"daily_goal:{date_key}",
        metadata=None,
        created_at=_now_iso(),
    )
    return points.DAILY_GOAL_REWARD


def award_streak_day(conn: sqlite3.Connection, streak_length: int) -> int:
    """Award IP for closing a session on a streak day. Idempotent per day."""
    date_key = _today_key()
    if _has_ledger_entry(conn, "streak_day", date_key):
        return 0

    reward = points.streak_day_reward(streak_length)
    if reward <= 0:
        return 0

    gam_repo.add_ip(
        conn,
        amount=reward,
        reason=f"streak_day:{date_key}",
        metadata=f'{{"streak": {streak_length}}}',
        created_at=_now_iso(),
    )
    return reward


def award_achievement(conn: sqlite3.Connection, achievement_id: str, ip: int) -> int:
    if gam_repo.is_unlocked(conn, achievement_id):
        return 0
    gam_repo.unlock(conn, achievement_id, unlocked_at=_now_iso(), ip=ip)
    gam_repo.add_ip(
        conn,
        amount=ip,
        reason=f"achievement:{achievement_id}",
        metadata=None,
        created_at=_now_iso(),
    )
    gam_repo.add_notification(
        conn,
        kind="achievement",
        title="Achievement unlocked",
        body=achievement_id,
        created_at=_now_iso(),
    )
    return ip


def award_challenge(conn: sqlite3.Connection, challenge_id: str, ip: int) -> int:
    gam_repo.add_ip(
        conn,
        amount=ip,
        reason=f"challenge:{challenge_id}",
        metadata=None,
        created_at=_now_iso(),
    )
    gam_repo.add_notification(
        conn,
        kind="challenge",
        title="Challenge completed",
        body=challenge_id,
        created_at=_now_iso(),
    )
    return ip


# ---------- Spending (4.4) ----------


def spend_reroll(conn: sqlite3.Connection, kind: str) -> int:
    """Spend IP for a reroll. Returns the cost. Raises if insufficient balance."""
    cost = points.REROLL_DAILY_COST if kind == "daily" else points.REROLL_WEEKLY_COST
    balance = gam_repo.ip_balance(conn)
    if balance < cost:
        raise ValueError(f"Insufficient IP: have {balance}, need {cost}")

    gam_repo.add_ip(
        conn,
        amount=-cost,
        reason=f"reroll:{kind}",
        metadata=None,
        created_at=_now_iso(),
    )
    return cost


def spend_streak_recovery(conn: sqlite3.Connection, lost_streak: int) -> tuple[int, int]:
    """Spend IP to recover a broken streak.

    Returns (cost, recovered_streak_length).
    Raises if insufficient balance or if lost_streak <= 0.
    """
    if lost_streak <= 0:
        raise ValueError("lost_streak must be positive")

    cost = points.streak_recovery_cost(lost_streak)
    balance = gam_repo.ip_balance(conn)
    if balance < cost:
        raise ValueError(f"Insufficient IP: have {balance}, need {cost}")

    gam_repo.add_ip(
        conn,
        amount=-cost,
        reason="streak_recovery",
        metadata=f'{{"lost_streak": {lost_streak}}}',
        created_at=_now_iso(),
    )
    return cost, points.recovered_streak_length(lost_streak)