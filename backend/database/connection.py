"""SQLite connection helpers."""

from __future__ import annotations

import sqlite3
import threading
from pathlib import Path

from backend.database.migrations import apply_pending_migrations

DEFAULT_DB_PATH = Path("data") / "writecraft.db"

# Write serialization: SQLite allows only one writer at a time. With
# check_same_thread=False we allow connections to cross threads (FastAPI's
# threadpool), but writes must be serialized. This lock does that.
_write_lock = threading.Lock()


def write_lock() -> threading.Lock:
    """Global write lock for SQLite. Use it around multi-statement writes."""
    return _write_lock


def get_connection(db_path: Path | None = None) -> sqlite3.Connection:
    path = db_path or DEFAULT_DB_PATH
    path.parent.mkdir(parents=True, exist_ok=True)

    conn = sqlite3.connect(
        str(path),
        isolation_level=None,
        check_same_thread=False,   # allow cross-thread use (FastAPI threadpool)
    )
    conn.row_factory = sqlite3.Row

    conn.execute("PRAGMA journal_mode = WAL;")
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA busy_timeout = 5000;")
    conn.execute("PRAGMA synchronous = NORMAL;")

    return conn


def init_db(db_path: Path | None = None) -> None:
    conn = get_connection(db_path)
    try:
        apply_pending_migrations(conn)
    finally:
        conn.close()