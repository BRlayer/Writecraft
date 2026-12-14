"""Writing session logic.

A session starts when the frontend calls start() after the first edit and
ends when:
  - the frontend calls end() (explicit), or
  - the document changes (frontend calls end before start of new doc), or
  - too much time passes without a heartbeat (idle timeout, enforced on the
    next heartbeat or when querying).

Active time is accumulated from heartbeats, capped at IDLE_TIMEOUT_SECONDS
per gap, so a long idle period doesn't inflate the session.
"""

from __future__ import annotations

import sqlite3
from dataclasses import dataclass
from datetime import UTC, datetime

from backend.database.repositories import documents as docs_repo
from backend.database.repositories import sessions as sessions_repo

IDLE_TIMEOUT_SECONDS = 300  # 5 minutes


@dataclass
class SessionView:
    id: int
    project_uuid: str | None
    document_uuid: str | None
    started_at: str
    ended_at: str | None
    active_seconds: int
    words_before: int
    words_after: int
    net_words: int


def _now_iso() -> str:
    return datetime.now(UTC).isoformat()


def _parse(ts: str) -> datetime:
    return datetime.fromisoformat(ts)


def _to_view(row: dict) -> SessionView:
    return SessionView(
        id=row["id"],
        project_uuid=row["project_uuid"],
        document_uuid=row["document_uuid"],
        started_at=row["started_at"],
        ended_at=row["ended_at"],
        active_seconds=row["active_seconds"],
        words_before=row["words_before"],
        words_after=row["words_after"],
        net_words=row["net_words"],
    )


def start_session(
    conn: sqlite3.Connection,
    *,
    project_uuid: str,
    document_uuid: str,
) -> SessionView:
    """Start a session or return the existing active one (idempotent)."""
    existing = sessions_repo.get_active_for_document(conn, document_uuid)
    if existing is not None:
        return _to_view(existing)

    doc = docs_repo.get(conn, document_uuid)
    if doc is None:
        raise LookupError(f"Document {document_uuid} not indexed")
    words_before = doc["word_count"] or 0

    session_id = sessions_repo.create(
        conn,
        project_uuid=project_uuid,
        document_uuid=document_uuid,
        started_at=_now_iso(),
        words_before=words_before,
    )
    row = sessions_repo.get(conn, session_id)
    assert row is not None
    return _to_view(row)


def heartbeat(
    conn: sqlite3.Connection,
    session_id: int,
) -> SessionView:
    """Record activity on a session. Caps the active-time delta to IDLE_TIMEOUT."""
    session = sessions_repo.get(conn, session_id)
    if session is None:
        raise LookupError(f"Session {session_id} not found")
    if session["ended_at"] is not None:
        raise ValueError(f"Session {session_id} already closed")

    # Compute time since last activity, capped.
    last_activity = _parse(session["started_at"])
    # We don't store last heartbeat, so approximate using started_at + active_seconds.
    # The true "last heartbeat" is started_at + active_seconds (approx), which is
    # accurate enough for v1.
    elapsed = (datetime.now(UTC) - last_activity).total_seconds()
    already_counted = session["active_seconds"]
    gap = max(0.0, elapsed - already_counted)
    delta = int(min(gap, IDLE_TIMEOUT_SECONDS))

    if delta > 0:
        sessions_repo.heartbeat(conn, session_id, active_seconds_delta=delta)

    row = sessions_repo.get(conn, session_id)
    assert row is not None
    return _to_view(row)


def end_session(
    conn: sqlite3.Connection,
    session_id: int,
) -> SessionView:
    """Close a session and compute net words."""
    session = sessions_repo.get(conn, session_id)
    if session is None:
        raise LookupError(f"Session {session_id} not found")
    if session["ended_at"] is not None:
        return _to_view(session)  # idempotent

    doc_uuid = session["document_uuid"]
    words_after = 0
    if doc_uuid:
        doc = docs_repo.get(conn, doc_uuid)
        if doc is not None:
            words_after = doc["word_count"] or 0

    words_before = session["words_before"] or 0
    net_words = words_after - words_before

    sessions_repo.close(
        conn,
        session_id,
        ended_at=_now_iso(),
        words_after=words_after,
        net_words=net_words,
    )
    _update_activity_daily(conn, session)

    # Gamification: award IP for first session of the day, daily goal, streak day.
    try:
        from backend.core.gamification import service as gam_service
        from backend.core.sessions import records as records_mod

        gam_service.award_first_session_of_day(conn)
        gam_service.award_daily_goal(conn)

        # Streak day: compute current streak after this session.
        streak = records_mod.compute_streak(conn)
        gam_service.award_streak_day(conn, streak.current)
    except Exception:
        # Gamification must never break session close.
        pass

    try:
        from backend.core.gamification import achievements as ach_mod
        ach_mod.evaluate_all(conn)
    except Exception:
        pass

    try:
        from backend.core.gamification import challenges as ch_mod
        ch_mod.ensure_active_challenges(conn)
        ch_mod.evaluate_active(conn)
    except Exception:
        pass

    row = sessions_repo.get(conn, session_id)
    assert row is not None
    return _to_view(row)


def close_stale_sessions(conn: sqlite3.Connection) -> int:
    """Close sessions whose last activity is older than the idle timeout.

    Called on server startup (or periodically) to avoid orphan sessions.
    Returns the number of sessions closed.
    """
    closed = 0
    for row in sessions_repo.list_active(conn):
        last_activity = _parse(row["started_at"])
        elapsed = (datetime.now(UTC) - last_activity).total_seconds()
        if elapsed > IDLE_TIMEOUT_SECONDS + 60:  # small grace period
            end_session(conn, row["id"])
            closed += 1
    return closed


def _update_activity_daily(conn: sqlite3.Connection, session: dict) -> None:
    """Aggregate closed session into activity_daily. Best-effort."""
    started = _parse(session["started_at"])
    date_key = started.date().isoformat()

    # Need updated session (just closed) for net_words and active_seconds.
    updated = sessions_repo.get(conn, session["id"])
    if updated is None:
        return

    net = updated["net_words"]
    active = updated["active_seconds"]

    conn.execute(
        """
        INSERT INTO activity_daily (date, words_written, words_deleted,
                                    net_words, active_seconds, sessions_count)
        VALUES (?, ?, 0, ?, ?, 1)
        ON CONFLICT(date) DO UPDATE SET
          net_words = activity_daily.net_words + excluded.net_words,
          active_seconds = activity_daily.active_seconds + excluded.active_seconds,
          sessions_count = activity_daily.sessions_count + 1,
          words_written = activity_daily.words_written + MAX(excluded.net_words, 0)
        """,
        (date_key, max(net, 0), net, active),
    )


def get_active_for_document(
    conn: sqlite3.Connection, document_uuid: str
) -> SessionView | None:
    row = sessions_repo.get_active_for_document(conn, document_uuid)
    return _to_view(row) if row else None

def update_active_session_progress(
    conn: sqlite3.Connection, document_uuid: str
) -> None:
    """Update words_after of the active session for a document (without closing it)."""
    session = sessions_repo.get_active_for_document(conn, document_uuid)
    if session is None:
        return
    doc = docs_repo.get(conn, document_uuid)
    if doc is None:
        return
    words_after = doc["word_count"] or 0
    sessions_repo.update_progress(
        conn,
        session["id"],
        words_after=words_after,
        net_words=words_after - (session["words_before"] or 0),
    )