"""Achievements: catalog loading and evaluation.

The catalog lives in achievements.json (editable by users). The engine loads it,
evaluates each achievement's condition against current stats, and unlocks the
ones that pass. Unlocking is idempotent.
"""

from __future__ import annotations

import json
import sqlite3
from dataclasses import dataclass
from pathlib import Path

from backend.core.gamification import service as gam_service
from backend.core.sessions import records as records_mod
from backend.database.repositories import activity as activity_repo
from backend.database.repositories import gamification as gam_repo

CATALOG_PATH = Path(__file__).parent / "achievements.json"


@dataclass
class Achievement:
    id: str
    category: str
    title: str
    description: str
    condition: dict
    ip_reward: int
    title_es: str = ""
    description_es: str = ""


def load_catalog() -> list[Achievement]:
    """Load and validate the catalog. Invalid entries are skipped with a warning."""
    if not CATALOG_PATH.is_file():
        return []
    try:
        raw = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    except Exception:
        return []
    entries = raw.get("achievements", [])
    catalog: list[Achievement] = []
    for entry in entries:
        try:
            catalog.append(
                Achievement(
                    id=entry["id"],
                    category=entry.get("category", "misc"),
                    title=entry["title"],
                    description=entry.get("description", ""),
                    condition=entry["condition"],
                    ip_reward=int(entry["ip_reward"]),
                    title_es=entry.get("title_es", ""),
                    description_es=entry.get("description_es", ""),
                )
            )
        except (KeyError, ValueError, TypeError):
            continue
    return catalog


def _stats_for_conditions(conn: sqlite3.Connection) -> dict:
    """Compute all stats needed to evaluate conditions."""
    totals = activity_repo.totals(conn)
    streak = records_mod.compute_streak(conn)

    projects_total = conn.execute(
        "SELECT COUNT(*) AS c FROM projects WHERE status != 'trashed'"
    ).fetchone()["c"]
    projects_completed = conn.execute(
        "SELECT COUNT(*) AS c FROM projects WHERE status = 'completed'"
    ).fetchone()["c"]
    documents_total = conn.execute("SELECT COUNT(*) AS c FROM documents").fetchone()["c"]

    return {
        "total_words": totals["total_words_written"],
        "total_sessions": totals["total_sessions"],
        "total_active_days": totals["total_active_days"],
        "total_projects": projects_total,
        "total_completed_projects": projects_completed,
        "total_documents": documents_total,
        "current_streak": streak.current,
    }


def _condition_met(condition: dict, stats: dict) -> bool:
    kind = condition.get("kind")
    threshold = condition.get("gte")
    if kind is None or threshold is None:
        return False
    value = stats.get(kind)
    if value is None:
        return False
    return value >= threshold


def evaluate_all(conn: sqlite3.Connection) -> list[str]:
    """Evaluate the catalog. Unlock and award IP for new achievements.

    Returns the list of newly unlocked achievement IDs.
    """
    catalog = load_catalog()
    if not catalog:
        return []

    stats = _stats_for_conditions(conn)
    newly_unlocked: list[str] = []

    for achievement in catalog:
        if gam_repo.is_unlocked(conn, achievement.id):
            continue
        if not _condition_met(achievement.condition, stats):
            continue
        gam_service.award_achievement(conn, achievement.id, achievement.ip_reward)
        newly_unlocked.append(achievement.id)

    return newly_unlocked


def get_catalog_with_progress(conn: sqlite3.Connection) -> list[dict]:
    """Return the catalog with per-achievement progress and unlocked state."""
    catalog = load_catalog()
    stats = _stats_for_conditions(conn)
    unlocked_ids = {r["id"] for r in gam_repo.list_unlocked(conn)}

    result: list[dict] = []
    for a in catalog:
        kind = a.condition.get("kind")
        threshold = a.condition.get("gte", 0)
        current = stats.get(kind, 0) if kind else 0
        result.append(
            {
                "id": a.id,
                "category": a.category,
                "title": a.title,
                "description": a.description,
                "title_es": a.title_es,
                "description_es": a.description_es,
                "ip_reward": a.ip_reward,
                "unlocked": a.id in unlocked_ids,
                "progress": min(current, threshold),
                "target": threshold,
            }
        )
    return result