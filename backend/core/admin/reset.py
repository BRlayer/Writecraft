"""Admin operations: gamification reset and factory reset.

Both require an explicit confirmation string (checked by the endpoint) so they
can't be triggered by a stray request.
"""

from __future__ import annotations

import shutil
import sqlite3
from pathlib import Path

from backend.database import connection as conn_mod
from backend.database.repositories import gamification as gam_repo

# ---------- Gamification reset ----------


def reset_gamification(conn: sqlite3.Connection) -> None:
    """Wipe gamification progress but keep projects, documents and sessions.

    Clears:
      - ink_points_ledger
      - achievements_unlocked
      - challenges_active
      - challenges_completed
      - notifications

    Resets goals to defaults:
      - daily_words = 300
      - weekly_words = 2000
    """
    conn.execute("DELETE FROM ink_points_ledger")
    conn.execute("DELETE FROM achievements_unlocked")
    conn.execute("DELETE FROM challenges_active")
    conn.execute("DELETE FROM challenges_completed")
    conn.execute("DELETE FROM notifications")

    gam_repo.set_goal(conn, "daily_words", target=300, enabled=1)
    gam_repo.set_goal(conn, "weekly_words", target=2000, enabled=1)


# ---------- Factory reset ----------


def factory_reset(data_root: Path | None = None) -> None:
    """Delete all user data: projects, DB, backups. Recreate an empty DB.

    Equivalent to:
      rm -rf data/
      init_db()

    The repo, code, templates and frontend are untouched.
    """
    # Access DEFAULT_DB_PATH at runtime so tests can monkeypatch it.
    db_path = conn_mod.DEFAULT_DB_PATH
    data_root = data_root or db_path.parent

    if data_root.exists():
        shutil.rmtree(data_root)

    # Recreate the DB with the schema and defaults.
    conn_mod.init_db()

    # Recreate the projects root unconditionally (explicit admin action).
    from backend.storage import paths as paths_mod
    paths_mod.get_projects_root().mkdir(parents=True, exist_ok=True)