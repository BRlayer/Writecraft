"""Timeline endpoints (project-scoped)."""

from __future__ import annotations

import sqlite3
import uuid
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException

from backend.api.dependencies import get_db
from backend.api.schemas.timeline import (
    TimelineEventCreateRequest,
    TimelineEventResponse,
    TimelineEventUpdateRequest,
)
from backend.database.repositories import timeline as tl_repo
from backend.storage import paths

router = APIRouter(
    prefix="/projects/{project_uuid}/timeline", tags=["timeline"]
)


def _now_iso() -> str:
    return datetime.now(UTC).isoformat()


def _load_project_or_404(project_uuid: str) -> None:
    project_dir = paths.get_projects_root() / project_uuid
    if not project_dir.is_dir():
        raise HTTPException(status_code=404, detail=f"Project {project_uuid} not found")


@router.get("", response_model=list[TimelineEventResponse])
def list_events(
    project_uuid: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> list[TimelineEventResponse]:
    _load_project_or_404(project_uuid)
    rows = tl_repo.list_by_project(conn, project_uuid)
    return [TimelineEventResponse(**r) for r in rows]


@router.post("", response_model=TimelineEventResponse, status_code=201)
def create_event(
    project_uuid: str,
    body: TimelineEventCreateRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> TimelineEventResponse:
    _load_project_or_404(project_uuid)
    event_id = str(uuid.uuid4())
    now = _now_iso()
    tl_repo.insert(
        conn,
        id=event_id,
        project_uuid=project_uuid,
        title=body.title.strip(),
        description=body.description,
        when_text=body.when_text,
        order_index=body.order_index,
        created_at=now,
        updated_at=now,
    )
    row = tl_repo.get(conn, event_id)
    assert row is not None
    return TimelineEventResponse(**row)


@router.get("/{event_id}", response_model=TimelineEventResponse)
def get_event(
    project_uuid: str,
    event_id: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> TimelineEventResponse:
    _load_project_or_404(project_uuid)
    row = tl_repo.get(conn, event_id)
    if row is None or row["project_uuid"] != project_uuid:
        raise HTTPException(status_code=404, detail=f"Event {event_id} not found")
    return TimelineEventResponse(**row)


@router.patch("/{event_id}", response_model=TimelineEventResponse)
def update_event(
    project_uuid: str,
    event_id: str,
    body: TimelineEventUpdateRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> TimelineEventResponse:
    _load_project_or_404(project_uuid)
    row = tl_repo.get(conn, event_id)
    if row is None or row["project_uuid"] != project_uuid:
        raise HTTPException(status_code=404, detail=f"Event {event_id} not found")
    tl_repo.update(
        conn,
        event_id,
        title=body.title,
        description=body.description,
        when_text=body.when_text,
        order_index=body.order_index,
        updated_at=_now_iso(),
    )
    row = tl_repo.get(conn, event_id)
    assert row is not None
    return TimelineEventResponse(**row)


@router.delete("/{event_id}", status_code=204)
def delete_event(
    project_uuid: str,
    event_id: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> None:
    _load_project_or_404(project_uuid)
    row = tl_repo.get(conn, event_id)
    if row is None or row["project_uuid"] != project_uuid:
        raise HTTPException(status_code=404, detail=f"Event {event_id} not found")
    tl_repo.delete(conn, event_id)