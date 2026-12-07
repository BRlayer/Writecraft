"""Writing session endpoints."""

from __future__ import annotations

import sqlite3

from fastapi import APIRouter, Depends, HTTPException

from backend.api.dependencies import get_db
from backend.api.schemas.session import SessionResponse, SessionStartRequest
from backend.core.sessions import service as sessions_service

router = APIRouter(prefix="/sessions", tags=["sessions"])


def _to_response(view: sessions_service.SessionView) -> SessionResponse:
    return SessionResponse(
        id=view.id,
        project_uuid=view.project_uuid,
        document_uuid=view.document_uuid,
        started_at=view.started_at,
        ended_at=view.ended_at,
        active_seconds=view.active_seconds,
        words_before=view.words_before,
        words_after=view.words_after,
        net_words=view.net_words,
    )


@router.post("/start", response_model=SessionResponse, status_code=201)
def start_session(
    body: SessionStartRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> SessionResponse:
    try:
        view = sessions_service.start_session(
            conn,
            project_uuid=body.project_uuid,
            document_uuid=body.document_uuid,
        )
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return _to_response(view)


@router.post("/{session_id}/heartbeat", response_model=SessionResponse)
def heartbeat(
    session_id: int,
    conn: sqlite3.Connection = Depends(get_db),
) -> SessionResponse:
    try:
        view = sessions_service.heartbeat(conn, session_id)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    return _to_response(view)


@router.post("/{session_id}/end", response_model=SessionResponse)
def end_session(
    session_id: int,
    conn: sqlite3.Connection = Depends(get_db),
) -> SessionResponse:
    try:
        view = sessions_service.end_session(conn, session_id)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return _to_response(view)