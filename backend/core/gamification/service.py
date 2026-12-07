"""Gamification state and helpers.

4.3 only: state read/write, IP balance. The business rules (when to award
points, when achievements unlock, when challenges complete) are in 4.4 and 4.5.
"""

from __future__ import annotations

import sqlite3
from datetime import UTC, datetime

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


def get_full_state(conn: sqlite3.Connection) -> dict:
    """Return state + goals + ip summary, ready for the client."""
    state = gam_repo.get_state(conn)
    goals = {g["id"]: {"target": g["target"], "enabled": bool(g["enabled"])} for g in gam_repo.list_goals(conn)}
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