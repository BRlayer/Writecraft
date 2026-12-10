"""Idea Vault endpoints."""

from __future__ import annotations

import sqlite3
import uuid
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException

from backend.api.dependencies import get_db
from backend.api.schemas.idea import (
    CATEGORIES,
    STATUSES,
    IdeaCreateRequest,
    IdeaResponse,
    IdeasSummary,
    IdeaUpdateRequest,
)
from backend.database.repositories import ideas as ideas_repo

router = APIRouter(prefix="/ideas", tags=["ideas"])


def _now_iso() -> str:
    return datetime.now(UTC).isoformat()


def _validate_category(category: str) -> None:
    if category not in CATEGORIES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid category {category!r}. Allowed: {list(CATEGORIES)}",
        )


def _validate_status(status: str) -> None:
    if status not in STATUSES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status {status!r}. Allowed: {list(STATUSES)}",
        )


def _to_response(row: dict) -> IdeaResponse:
    return IdeaResponse(**row)


@router.get("", response_model=list[IdeaResponse])
def list_ideas(
    status: str | None = None,
    category: str | None = None,
    project_uuid: str | None = None,
    tag: str | None = None,
    limit: int = 100,
    conn: sqlite3.Connection = Depends(get_db),
) -> list[IdeaResponse]:
    if status is not None:
        _validate_status(status)
    if category is not None:
        _validate_category(category)
    rows = ideas_repo.list_all(
        conn,
        status=status,
        category=category,
        project_uuid=project_uuid,
        tag=tag,
        limit=limit,
    )
    return [_to_response(r) for r in rows]


@router.get("/summary", response_model=IdeasSummary)
def ideas_summary(conn: sqlite3.Connection = Depends(get_db)) -> IdeasSummary:
    counts = ideas_repo.count_by_status(conn)
    return IdeasSummary(
        pending=counts.get("pending", 0),
        developed=counts.get("developed", 0),
        archived=counts.get("archived", 0),
        total=sum(counts.values()),
    )


@router.post("", response_model=IdeaResponse, status_code=201)
def create_idea(
    body: IdeaCreateRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> IdeaResponse:
    _validate_category(body.category)
    idea_id = str(uuid.uuid4())
    now = _now_iso()

    # If no title, use the first line of content (truncated).
    title = body.title.strip() or body.content.strip().split("\n")[0][:80]

    ideas_repo.insert(
        conn,
        id=idea_id,
        title=title,
        content=body.content,
        category=body.category,
        tags=body.tags,
        status="pending",
        project_uuid=body.project_uuid,
        created_at=now,
        updated_at=now,
    )
    row = ideas_repo.get(conn, idea_id)
    assert row is not None
    return _to_response(row)


@router.get("/{idea_id}", response_model=IdeaResponse)
def get_idea(
    idea_id: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> IdeaResponse:
    row = ideas_repo.get(conn, idea_id)
    if row is None:
        raise HTTPException(status_code=404, detail=f"Idea {idea_id} not found")
    return _to_response(row)


@router.patch("/{idea_id}", response_model=IdeaResponse)
def update_idea(
    idea_id: str,
    body: IdeaUpdateRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> IdeaResponse:
    row = ideas_repo.get(conn, idea_id)
    if row is None:
        raise HTTPException(status_code=404, detail=f"Idea {idea_id} not found")
    if body.category is not None:
        _validate_category(body.category)
    if body.status is not None:
        _validate_status(body.status)

    ideas_repo.update(
        conn,
        idea_id,
        title=body.title,
        content=body.content,
        category=body.category,
        tags=body.tags,
        status=body.status,
        project_uuid=body.project_uuid,
        updated_at=_now_iso(),
    )
    row = ideas_repo.get(conn, idea_id)
    assert row is not None
    return _to_response(row)


@router.delete("/{idea_id}", status_code=204)
def delete_idea(
    idea_id: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> None:
    row = ideas_repo.get(conn, idea_id)
    if row is None:
        raise HTTPException(status_code=404, detail=f"Idea {idea_id} not found")
    ideas_repo.delete(conn, idea_id)