"""Numbered SQL migrations.

Rules (PROJECT.md §16.4):
- Migrations are numbered SQL files: 001_init.sql, 002_*.sql, ...
- Applied migrations are recorded in schema_migrations.
- Pending migrations are applied in order, each in its own transaction.
- Never drop or reset an existing DB. If a migration fails, roll back that one
  and raise; already-applied migrations stay applied.
"""

from __future__ import annotations

import re
import sqlite3
from datetime import UTC, datetime
from pathlib import Path

MIGRATIONS_DIR = Path(__file__).parent / "migrations"
_MIGRATION_RE = re.compile(r"^(\d+)_.+\.sql$")


def _discover_migrations() -> list[tuple[int, Path]]:
    """Return (version, path) sorted by version. Raises on duplicate versions."""
    found: dict[int, Path] = {}
    if not MIGRATIONS_DIR.exists():
        return []

    for path in sorted(MIGRATIONS_DIR.iterdir()):
        m = _MIGRATION_RE.match(path.name)
        if not m:
            continue
        version = int(m.group(1))
        if version in found:
            raise RuntimeError(
                f"Duplicate migration version {version}: "
                f"{found[version].name} and {path.name}"
            )
        found[version] = path

    return sorted(found.items())


def _ensure_control_table(conn: sqlite3.Connection) -> None:
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS schema_migrations (
          version INTEGER PRIMARY KEY,
          applied_at TEXT NOT NULL
        )
        """
    )


def _applied_versions(conn: sqlite3.Connection) -> set[int]:
    rows = conn.execute("SELECT version FROM schema_migrations").fetchall()
    return {row["version"] for row in rows}


def _strip_line_comments(sql: str) -> str:
    """Remove SQL line comments (-- ...) while preserving string literals.

    SQLite has no block comments (/* */ is not standard SQLite; it tolerates
    them in some versions but we don't use them). We only strip line comments.
    String literals in single quotes are preserved as-is.
    """
    out_lines: list[str] = []
    for line in sql.splitlines():
        # Walk the line, track whether we're inside a single-quoted string.
        in_string = False
        i = 0
        while i < len(line):
            ch = line[i]
            if ch == "'":
                in_string = not in_string
                i += 1
            elif ch == "-" and not in_string and i + 1 < len(line) and line[i + 1] == "-":
                # Line comment starts here; drop the rest.
                break
            else:
                i += 1
        out_lines.append(line[:i])
    return "\n".join(out_lines)


def _split_statements(sql: str) -> list[str]:
    """Split a SQL script into individual statements.

    Comments are stripped first so semicolons inside '-- ...' don't split
    statements. String literals are preserved. Our migrations don't use
    block comments or procedural SQL.
    """
    cleaned = _strip_line_comments(sql)
    statements: list[str] = []
    for raw in cleaned.split(";"):
        stmt = raw.strip()
        if stmt:
            statements.append(stmt)
    return statements


def apply_pending_migrations(conn: sqlite3.Connection) -> list[int]:
    """Apply pending migrations in order. Returns the list of versions applied."""
    _ensure_control_table(conn)
    applied = _applied_versions(conn)
    applied_now: list[int] = []

    for version, path in _discover_migrations():
        if version in applied:
            continue

        sql = path.read_text(encoding="utf-8")

        # Explicit transaction per migration. We use BEGIN/COMMIT instead of
        # executescript() because executescript() issues an implicit COMMIT
        # that would break atomicity. Each statement is executed individually
        # so a failure rolls back the whole migration.
        conn.execute("BEGIN")
        try:
            for stmt in _split_statements(sql):
                conn.execute(stmt)
            conn.execute(
                "INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)",
                (version, datetime.now(UTC).isoformat()),
            )
            conn.execute("COMMIT")
        except Exception as exc:
            conn.execute("ROLLBACK")
            raise RuntimeError(f"Migration {path.name} failed: {exc}") from exc

        applied_now.append(version)

    return applied_now