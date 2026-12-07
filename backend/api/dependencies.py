"""FastAPI dependencies."""

from __future__ import annotations

import sqlite3
from collections.abc import Iterator

from backend.database.connection import get_connection


def get_db() -> Iterator[sqlite3.Connection]:
    """One connection per request; closed after the response is sent."""
    conn = get_connection()
    try:
        yield conn
    finally:
        conn.close()