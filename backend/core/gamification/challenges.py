"""Challenges: catalog, rotation, evaluation, reroll.

Challenges are rotated daily (kind='daily') and weekly (kind='weekly').
The catalog is in challenges.json. Rotation avoids repeating recent slugs.
Evaluation runs when a session ends and checks the active challenges.
"""

from __future__ import annotations

import json
import random
import sqlite3
import uuid
from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta
from pathlib import Path

from backend.core.gamification import service as gam_service
from backend.database.repositories import activity as activity_repo
from backend.database.repositories import gamification as gam_repo

CATALOG_PATH = Path(__file__).parent / "challenges.json"


@dataclass
class ChallengeDef:
    id: str
    title: str
    description: str
    goal: dict
    difficulty: str
    ip_reward: int
    title_es: str = ""
    description_es: str = ""


def _load_catalog() -> dict[str, list[ChallengeDef]]:
    if not CATALOG_PATH.is_file():
        return {"daily": [], "weekly": []}
    try:
        raw = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    except Exception:
        return {"daily": [], "weekly": []}

    result: dict[str, list[ChallengeDef]] = {"daily": [], "weekly": []}
    for kind in ("daily", "weekly"):
        for entry in raw.get(kind, []):
            try:
                result[kind].append(
                    ChallengeDef(
                        id=entry["id"],
                        title=entry["title"],
                        description=entry.get("description", ""),
                        goal=entry["goal"],
                        difficulty=entry.get("difficulty", "medium"),
                        ip_reward=int(entry["ip_reward"]),
                        title_es=entry.get("title_es", ""),
                        description_es=entry.get("description_es", ""),
                    )
                )
            except (KeyError, ValueError, TypeError):
                continue
    return result


def _now_iso() -> str:
    return datetime.now(UTC).isoformat()


def _today_start_iso() -> str:
    return date.today().isoformat()


def _today_end_iso() -> str:
    return (date.today() + timedelta(days=1)).isoformat()


def _week_start_iso() -> str:
    today = date.today()
    monday = today - timedelta(days=today.weekday())
    return monday.isoformat()


def _week_end_iso() -> str:
    today = date.today()
    monday = today - timedelta(days=today.weekday())
    return (monday + timedelta(days=7)).isoformat()


def _pick_slug(kind: str, catalog: dict[str, list[ChallengeDef]], recent: list[str]) -> ChallengeDef | None:
    pool = catalog.get(kind, [])
    if not pool:
        return None
    candidates = [c for c in pool if c.id not in recent]
    if not candidates:
        candidates = pool
    return random.choice(candidates)


def ensure_active_challenges(conn: sqlite3.Connection) -> None:
    """Ensure there is exactly one active challenge per kind (daily, weekly).

    If the active one expired, replace it. If there is none, create one.
    """
    catalog = _load_catalog()
    today = _today_start_iso()

    for kind in ("daily", "weekly"):
        active = gam_repo.get_active(conn, kind)
        if active is not None:
            expires_at = active["expires_at"]
            if expires_at > today:
                continue  # still valid
            # Expired: delete and replace.
            gam_repo.delete_active(conn, active["id"])

        recent = gam_repo.recent_challenge_slugs(conn, kind, limit=3)
        chosen = _pick_slug(kind, catalog, recent)
        if chosen is None:
            continue

        if kind == "daily":
            started_at = _today_start_iso()
            expires_at = _today_end_iso()
        else:
            started_at = _week_start_iso()
            expires_at = _week_end_iso()

        gam_repo.insert_active(
            conn,
            id=f"{kind}_{uuid.uuid4().hex[:8]}",
            type=kind,
            slug=chosen.id,
            title=chosen.title,
            description=chosen.description,
            goal_kind=chosen.goal["kind"],
            goal_value=int(chosen.goal["gte"]),
            difficulty=chosen.difficulty,
            ip_reward=chosen.ip_reward,
            started_at=started_at,
            expires_at=expires_at,
            progress=0,
            is_custom=0,
        )


def _current_value(conn: sqlite3.Connection, kind: str) -> int:
    today = date.today().isoformat()
    if kind == "words_today":
        row = activity_repo.get(conn, today)
        return max(0, row["net_words"]) if row else 0
    if kind == "seconds_today":
        row = activity_repo.get(conn, today)
        return row["active_seconds"] if row else 0
    if kind == "sessions_today":
        row = activity_repo.get(conn, today)
        return row["sessions_count"] if row else 0
    if kind == "words_this_week":
        return max(0, _sum_week(conn, "net_words"))
    if kind == "active_days_this_week":
        return _count_week_active_days(conn)
    if kind == "sessions_this_week":
        return _sum_week(conn, "sessions_count")
    return 0


def _week_rows(conn: sqlite3.Connection) -> list[dict]:
    start = _week_start_iso()
    end = _week_end_iso()
    return activity_repo.get_range(conn, start, end)


def _sum_week(conn: sqlite3.Connection, field: str) -> int:
    return sum((r[field] or 0) for r in _week_rows(conn))


def _count_week_active_days(conn: sqlite3.Connection) -> int:
    return sum(1 for r in _week_rows(conn) if (r["sessions_count"] or 0) > 0)


def evaluate_active(conn: sqlite3.Connection) -> list[str]:
    """Evaluate active challenges; complete any whose goal is met.

    Returns the list of newly completed challenge slugs.
    """
    completed: list[str] = []
    for kind in ("daily", "weekly"):
        active = gam_repo.get_active(conn, kind)
        if active is None:
            continue

        current = _current_value(conn, active["goal_kind"])
        gam_repo.update_progress(conn, active["id"], current)

        if current < active["goal_value"]:
            continue

        # Goal met: record completion, award IP, delete active.
        gam_repo.record_completed(
            conn,
            id=uuid.uuid4().hex,
            challenge_id=active["slug"] or active["id"],
            completed_at=_now_iso(),
            ip_awarded=active["ip_reward"],
        )
        gam_service.award_challenge(conn, active["slug"] or active["id"], active["ip_reward"])
        gam_repo.delete_active(conn, active["id"])
        completed.append(active["slug"] or active["id"])

    return completed


def reroll(conn: sqlite3.Connection, kind: str) -> dict:
    """Spend IP and replace the active challenge of `kind` with a new one."""
    if kind not in ("daily", "weekly"):
        raise ValueError(f"Unknown challenge kind: {kind}")

    active = gam_repo.get_active(conn, kind)
    if active is None:
        raise ValueError(f"No active {kind} challenge to reroll")

    # Spend IP first (raises if insufficient).
    gam_service.spend_reroll(conn, kind)

    catalog = _load_catalog()
    recent = gam_repo.recent_challenge_slugs(conn, kind, limit=3)
    if active["slug"] and active["slug"] not in recent:
        recent.append(active["slug"])
    chosen = _pick_slug(kind, catalog, recent)
    if chosen is None:
        raise ValueError("No alternative challenge available")

    gam_repo.delete_active(conn, active["id"])

    if kind == "daily":
        started_at = _today_start_iso()
        expires_at = _today_end_iso()
    else:
        started_at = _week_start_iso()
        expires_at = _week_end_iso()

    gam_repo.insert_active(
        conn,
        id=f"{kind}_{uuid.uuid4().hex[:8]}",
        type=kind,
        slug=chosen.id,
        title=chosen.title,
        description=chosen.description,
        goal_kind=chosen.goal["kind"],
        goal_value=int(chosen.goal["gte"]),
        difficulty=chosen.difficulty,
        ip_reward=chosen.ip_reward,
        started_at=started_at,
        expires_at=expires_at,
        progress=0,
        is_custom=0,
    )

    return gam_repo.get_active(conn, kind) or {}