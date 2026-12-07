"""SQL access for the gamification tables."""

from __future__ import annotations

import sqlite3
from typing import Any

# ---------- gamification_state ----------


def get_state(conn: sqlite3.Connection) -> dict[str, str]:
    rows = conn.execute("SELECT key, value FROM gamification_state").fetchall()
    return {r["key"]: r["value"] for r in rows}


def set_state(conn: sqlite3.Connection, updates: dict[str, str]) -> None:
    for key, value in updates.items():
        conn.execute(
            """
            INSERT INTO gamification_state (key, value) VALUES (?, ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value
            """,
            (key, value),
        )


# ---------- achievements_unlocked ----------


def list_unlocked(conn: sqlite3.Connection) -> list[dict[str, Any]]:
    rows = conn.execute(
        "SELECT * FROM achievements_unlocked ORDER BY unlocked_at DESC"
    ).fetchall()
    return [dict(r) for r in rows]


def unlock(conn: sqlite3.Connection, achievement_id: str, *, unlocked_at: str, ip: int) -> None:
    conn.execute(
        """
        INSERT INTO achievements_unlocked (id, unlocked_at, ip_awarded)
        VALUES (?, ?, ?)
        ON CONFLICT(id) DO NOTHING
        """,
        (achievement_id, unlocked_at, ip),
    )


def is_unlocked(conn: sqlite3.Connection, achievement_id: str) -> bool:
    row = conn.execute(
        "SELECT 1 FROM achievements_unlocked WHERE id = ?", (achievement_id,)
    ).fetchone()
    return row is not None


# ---------- ink_points_ledger ----------


def add_ip(
    conn: sqlite3.Connection,
    *,
    amount: int,
    reason: str,
    metadata: str | None,
    created_at: str,
) -> None:
    conn.execute(
        """
        INSERT INTO ink_points_ledger (amount, reason, metadata, created_at)
        VALUES (?, ?, ?, ?)
        """,
        (amount, reason, metadata, created_at),
    )


def ip_balance(conn: sqlite3.Connection) -> int:
    row = conn.execute(
        "SELECT COALESCE(SUM(amount), 0) AS balance FROM ink_points_ledger"
    ).fetchone()
    return int(row["balance"]) if row else 0


def ip_summary(conn: sqlite3.Connection) -> dict[str, int]:
    row = conn.execute(
        """
        SELECT
          COALESCE(SUM(CASE WHEN amount > 0 THEN amount ELSE 0 END), 0) AS earned,
          COALESCE(SUM(CASE WHEN amount < 0 THEN -amount ELSE 0 END), 0) AS spent,
          COALESCE(SUM(amount), 0) AS balance
        FROM ink_points_ledger
        """
    ).fetchone()
    return {
        "earned": int(row["earned"]),
        "spent": int(row["spent"]),
        "balance": int(row["balance"]),
    } if row else {"earned": 0, "spent": 0, "balance": 0}


def list_ledger(conn: sqlite3.Connection, limit: int = 50) -> list[dict[str, Any]]:
    rows = conn.execute(
        "SELECT * FROM ink_points_ledger ORDER BY id DESC LIMIT ?", (limit,)
    ).fetchall()
    return [dict(r) for r in rows]


# ---------- challenges_active ----------


def get_active(conn: sqlite3.Connection, kind: str) -> dict[str, Any] | None:
    row = conn.execute(
        "SELECT * FROM challenges_active WHERE type = ? ORDER BY started_at DESC LIMIT 1",
        (kind,),
    ).fetchone()
    return dict(row) if row else None


def list_active(conn: sqlite3.Connection) -> list[dict[str, Any]]:
    rows = conn.execute(
        "SELECT * FROM challenges_active ORDER BY type, started_at DESC"
    ).fetchall()
    return [dict(r) for r in rows]


def insert_active(
    conn: sqlite3.Connection,
    *,
    id: str,
    type: str,
    slug: str | None,
    title: str,
    description: str | None,
    goal_kind: str,
    goal_value: int,
    difficulty: str,
    ip_reward: int,
    started_at: str,
    expires_at: str,
    progress: int = 0,
    is_custom: int = 0,
) -> None:
    conn.execute(
        """
        INSERT INTO challenges_active
          (id, type, slug, title, description, goal_kind, goal_value, difficulty,
           ip_reward, started_at, expires_at, progress, is_custom)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (id, type, slug, title, description, goal_kind, goal_value, difficulty,
         ip_reward, started_at, expires_at, progress, is_custom),
    )


def update_progress(conn: sqlite3.Connection, challenge_id: str, progress: int) -> None:
    conn.execute(
        "UPDATE challenges_active SET progress = ? WHERE id = ?",
        (progress, challenge_id),
    )


def delete_active(conn: sqlite3.Connection, challenge_id: str) -> None:
    conn.execute("DELETE FROM challenges_active WHERE id = ?", (challenge_id,))


# ---------- challenges_completed ----------


def record_completed(
    conn: sqlite3.Connection,
    *,
    id: str,
    challenge_id: str,
    completed_at: str,
    ip_awarded: int,
) -> None:
    conn.execute(
        """
        INSERT INTO challenges_completed (id, challenge_id, completed_at, ip_awarded)
        VALUES (?, ?, ?, ?)
        """,
        (id, challenge_id, completed_at, ip_awarded),
    )


def count_completed(conn: sqlite3.Connection) -> int:
    row = conn.execute("SELECT COUNT(*) AS c FROM challenges_completed").fetchone()
    return int(row["c"]) if row else 0


# ---------- goals ----------


def list_goals(conn: sqlite3.Connection) -> list[dict[str, Any]]:
    rows = conn.execute("SELECT * FROM goals ORDER BY id").fetchall()
    return [dict(r) for r in rows]


def get_goal(conn: sqlite3.Connection, goal_id: str) -> dict[str, Any] | None:
    row = conn.execute("SELECT * FROM goals WHERE id = ?", (goal_id,)).fetchone()
    return dict(row) if row else None


def set_goal(conn: sqlite3.Connection, goal_id: str, *, target: int, enabled: int) -> None:
    conn.execute(
        """
        INSERT INTO goals (id, target, enabled) VALUES (?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET target = excluded.target, enabled = excluded.enabled
        """,
        (goal_id, target, enabled),
    )


# ---------- notifications ----------


def add_notification(
    conn: sqlite3.Connection,
    *,
    kind: str,
    title: str,
    body: str | None,
    created_at: str,
) -> int:
    cur = conn.execute(
        """
        INSERT INTO notifications (kind, title, body, read, created_at)
        VALUES (?, ?, ?, 0, ?)
        """,
        (kind, title, body, created_at),
    )
    return cur.lastrowid


def list_notifications(conn: sqlite3.Connection, limit: int = 20) -> list[dict[str, Any]]:
    rows = conn.execute(
        "SELECT * FROM notifications ORDER BY id DESC LIMIT ?", (limit,)
    ).fetchall()
    return [dict(r) for r in rows]


def mark_read(conn: sqlite3.Connection, notification_id: int) -> None:
    conn.execute("UPDATE notifications SET read = 1 WHERE id = ?", (notification_id,))


def list_completed(
    conn: sqlite3.Connection, limit: int = 20
) -> list[dict[str, Any]]:
    rows = conn.execute(
        "SELECT * FROM challenges_completed ORDER BY completed_at DESC LIMIT ?",
        (limit,),
    ).fetchall()
    return [dict(r) for r in rows]


def recent_challenge_slugs(
    conn: sqlite3.Connection, kind: str, limit: int = 3
) -> list[str]:
    """Recent challenge slugs of a given kind (daily/weekly), to avoid repeats."""
    rows = conn.execute(
        """
        SELECT challenge_id FROM challenges_completed
        WHERE challenge_id LIKE ?
        ORDER BY completed_at DESC LIMIT ?
        """,
        (f"{kind}_%", limit),
    ).fetchall()
    return [r["challenge_id"] for r in rows]

def list_unread(conn: sqlite3.Connection, limit: int = 20) -> list[dict[str, Any]]:
    rows = conn.execute(
        "SELECT * FROM notifications WHERE read = 0 ORDER BY id DESC LIMIT ?",
        (limit,),
    ).fetchall()
    return [dict(r) for r in rows]


def count_unread(conn: sqlite3.Connection) -> int:
    row = conn.execute(
        "SELECT COUNT(*) AS c FROM notifications WHERE read = 0"
    ).fetchone()
    return int(row["c"]) if row else 0


def mark_all_read(conn: sqlite3.Connection) -> None:
    conn.execute("UPDATE notifications SET read = 1 WHERE read = 0")