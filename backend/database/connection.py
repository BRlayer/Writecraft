"""SQLite connection helpers.

SQLite is an index and structured log, never the source of truth for document
content (see PROJECT.md §13). Connections are opened with sane pragmas so the
DB behaves predictably under concurrent access from the app and external tools.
"""

from __future__ import annotations

import sqlite3
from pathlib import Path

from backend.database.migrations import apply_pending_migrations

# Default location for Etapa 0. Etapa 1 will move this under the app data dir
# configured in Settings.
DEFAULT_DB_PATH = Path("data") / "writecraft.db"


def get_connection(db_path: Path | None = None) -> sqlite3.Connection:
    """Open a SQLite connection with the pragmas Writecraft relies on."""
    path = db_path or DEFAULT_DB_PATH
    path.parent.mkdir(parents=True, exist_ok=True)

    conn = sqlite3.connect(str(path), isolation_level=None)
    conn.row_factory = sqlite3.Row

    # WAL: better concurrency between readers and writers.
    conn.execute("PRAGMA journal_mode = WAL;")
    # Enforce foreign keys (off by default in SQLite).
    conn.execute("PRAGMA foreign_keys = ON;")
    # Wait up to 5s if the DB is locked instead of failing immediately.
    conn.execute("PRAGMA busy_timeout = 5000;")
    # Durability without full fsync on every commit (good for local-first).
    conn.execute("PRAGMA synchronous = NORMAL;")

    return conn


def init_db(db_path: Path | None = None) -> None:
    """Create the DB if missing and apply all pending migrations."""
    conn = get_connection(db_path)
    try:
        apply_pending_migrations(conn)
    finally:
        conn.close()