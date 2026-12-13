"""Chapter Planner endpoints (project-scoped)."""

from __future__ import annotations

import sqlite3
import uuid
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException

from backend.api.dependencies import get_db
from backend.api.schemas.chapter import (
    ChapterCreateRequest,
    ChapterResponse,
    ChapterUpdateRequest,
)
from backend.database.repositories import chapters as chapters_repo
from backend.storage import paths

router = APIRouter(prefix="/projects/{project_uuid}/chapters", tags=["chapters"])


def _now_iso() -> str:
    return datetime.now(UTC).isoformat()


def _load_project_or_404(project_uuid: str) -> None:
    project_dir = paths.get_projects_root() / project_uuid
    if not project_dir.is_dir():
        raise HTTPException(status_code=404, detail=f"Project {project_uuid} not found")


@router.get("", response_model=list[ChapterResponse])
def list_chapters(
    project_uuid: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> list[ChapterResponse]:
    _load_project_or_404(project_uuid)
    rows = chapters_repo.list_by_project(conn, project_uuid)
    return [ChapterResponse(**r) for r in rows]


@router.post("", response_model=ChapterResponse, status_code=201)
def create_chapter(
    project_uuid: str,
    body: ChapterCreateRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> ChapterResponse:
    _load_project_or_404(project_uuid)
    chapter_id = str(uuid.uuid4())
    now = _now_iso()
    chapters_repo.insert(
        conn,
        id=chapter_id,
        project_uuid=project_uuid,
        title=body.title.strip(),
        summary=body.summary,
        order_index=body.order_index,
        document_uuid=body.document_uuid,
        created_at=now,
        updated_at=now,
    )
    row = chapters_repo.get(conn, chapter_id)
    assert row is not None
    return ChapterResponse(**row)


@router.get("/{chapter_id}", response_model=ChapterResponse)
def get_chapter(
    project_uuid: str,
    chapter_id: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> ChapterResponse:
    _load_project_or_404(project_uuid)
    row = chapters_repo.get(conn, chapter_id)
    if row is None or row["project_uuid"] != project_uuid:
        raise HTTPException(status_code=404, detail=f"Chapter {chapter_id} not found")
    return ChapterResponse(**row)


@router.patch("/{chapter_id}", response_model=ChapterResponse)
def update_chapter(
    project_uuid: str,
    chapter_id: str,
    body: ChapterUpdateRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> ChapterResponse:
    _load_project_or_404(project_uuid)
    row = chapters_repo.get(conn, chapter_id)
    if row is None or row["project_uuid"] != project_uuid:
        raise HTTPException(status_code=404, detail=f"Chapter {chapter_id} not found")
    chapters_repo.update(
        conn,
        chapter_id,
        title=body.title,
        summary=body.summary,
        order_index=body.order_index,
        document_uuid=body.document_uuid,
        clear_document=body.clear_document,
        updated_at=_now_iso(),
    )
    row = chapters_repo.get(conn, chapter_id)
    assert row is not None
    return ChapterResponse(**row)


@router.delete("/{chapter_id}", status_code=204)
def delete_chapter(
    project_uuid: str,
    chapter_id: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> None:
    _load_project_or_404(project_uuid)
    row = chapters_repo.get(conn, chapter_id)
    if row is None or row["project_uuid"] != project_uuid:
        raise HTTPException(status_code=404, detail=f"Chapter {chapter_id} not found")
    chapters_repo.delete(conn, chapter_id)