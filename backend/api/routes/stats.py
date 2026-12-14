"""Stats endpoints for the Dashboard and Progress views."""

from __future__ import annotations

import sqlite3
from datetime import date

from fastapi import APIRouter, Depends, Query

from backend.api.dependencies import get_db
from backend.api.schemas.stats import (
    DailyActivity,
    MonthlyActivity,
    MonthlyResponse,
    OverviewResponse,
    RecentDocument,
    RecentSession,
    TodayResponse,
    WeeklyResponse,
)
from backend.core.sessions import records as records_mod
from backend.database.repositories import activity as activity_repo
from backend.database.repositories import documents as docs_repo
from backend.database.repositories import projects as projects_repo
from backend.database.repositories import sessions as sessions_repo

router = APIRouter(prefix="/stats", tags=["stats"])


@router.get("/overview", response_model=OverviewResponse)
def overview(conn: sqlite3.Connection = Depends(get_db)) -> OverviewResponse:
    totals = activity_repo.totals(conn)
    streak = records_mod.compute_streak(conn)
    recs = records_mod.compute_records(conn)
    averages = records_mod.compute_averages(conn)
    weekly_record = activity_repo.weekly_max(conn)

    return OverviewResponse(
        total_words_written=totals["total_words_written"],
        total_active_seconds=totals["total_active_seconds"],
        total_sessions=totals["total_sessions"],
        total_active_days=totals["total_active_days"],
        current_streak=streak.current,
        best_streak=streak.best,
        record_words_in_a_day=recs.words_in_a_day,
        record_words_in_a_session=recs.words_in_a_session,
        record_words_in_a_week=weekly_record,
        avg_words_per_active_day=averages.words_per_active_day,
        avg_words_per_session=averages.words_per_session,
        avg_seconds_per_session=averages.seconds_per_session,
        total_challenges_completed=0,  # se llenará en 4.5
    )


@router.get("/weekly", response_model=WeeklyResponse)
def weekly(
    days: int = Query(default=7, ge=1, le=365),
    conn: sqlite3.Connection = Depends(get_db),
) -> WeeklyResponse:
    week = records_mod.weekly_activity(conn, days=days)
    return WeeklyResponse(
        days=[
            DailyActivity(
                date=d["date"],
                net_words=d["net_words"],
                active_seconds=d["active_seconds"],
                sessions_count=d["sessions_count"],
            )
            for d in week
        ]
    )

@router.get("/monthly", response_model=MonthlyResponse)
def monthly(
    months: int = Query(default=12, ge=1, le=60),
    conn: sqlite3.Connection = Depends(get_db),
) -> MonthlyResponse:
    history = records_mod.monthly_history(conn, months=months)
    return MonthlyResponse(
        months=[
            MonthlyActivity(
                month=m["month"],
                net_words=m["net_words"],
                active_seconds=m["active_seconds"],
                sessions_count=m["sessions_count"],
                active_days=m["active_days"],
            )
            for m in history
        ]
    )


@router.get("/recent-sessions", response_model=list[RecentSession])
def recent_sessions(
    limit: int = Query(default=10, ge=1, le=100),
    conn: sqlite3.Connection = Depends(get_db),
) -> list[RecentSession]:
    rows = sessions_repo.list_recent_closed(conn, limit=limit)
    result: list[RecentSession] = []
    for row in rows:
        doc_title = None
        if row["document_uuid"]:
            doc = docs_repo.get(conn, row["document_uuid"])
            if doc is not None:
                doc_title = doc["title"]
        result.append(
            RecentSession(
                id=row["id"],
                project_uuid=row["project_uuid"],
                document_uuid=row["document_uuid"],
                document_title=doc_title,
                started_at=row["started_at"],
                ended_at=row["ended_at"],
                active_seconds=row["active_seconds"],
                net_words=row["net_words"],
            )
        )
    return result


@router.get("/today", response_model=TodayResponse)
def today(conn: sqlite3.Connection = Depends(get_db)) -> TodayResponse:
    key = date.today().isoformat()
    row = activity_repo.get(conn, key)
    base_net = row["net_words"] if row else 0
    base_active = row["active_seconds"] if row else 0
    base_sessions = row["sessions_count"] if row else 0

    # Add the progress of any active session today.
    active_sessions = conn.execute(
        "SELECT net_words, active_seconds FROM writing_sessions "
        "WHERE ended_at IS NULL AND started_at LIKE ?",
        (f"{key}%",),
    ).fetchall()
    for s in active_sessions:
        base_net += s["net_words"] or 0
        base_active += s["active_seconds"] or 0
        base_sessions += 1

    return TodayResponse(
        date=key,
        net_words=base_net,
        active_seconds=base_active,
        sessions_count=base_sessions,
    )

@router.get("/recent-documents", response_model=list[RecentDocument])
def recent_documents(
    limit: int = Query(default=5, ge=1, le=50),
    conn: sqlite3.Connection = Depends(get_db),
) -> list[RecentDocument]:
    rows = docs_repo.list_recent(conn, limit=limit)
    result: list[RecentDocument] = []
    for row in rows:
        project_name = None
        proj = projects_repo.get(conn, row["project_uuid"])
        if proj is not None:
            project_name = proj["name"]
        result.append(
            RecentDocument(
                uuid=row["uuid"],
                project_uuid=row["project_uuid"],
                project_name=project_name,
                path=row["path"],
                title=row["title"],
                word_count=row["word_count"],
                updated_at=row["updated_at"],
            )
        )
    return result