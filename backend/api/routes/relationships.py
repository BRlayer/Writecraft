"""Relationship endpoints (project-scoped)."""

from __future__ import annotations

import sqlite3
import uuid
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException

from backend.api.dependencies import get_db
from backend.api.schemas.relationship import (
    KINDS,
    RelationshipCreateRequest,
    RelationshipResponse,
    RelationshipUpdateRequest,
)
from backend.database.repositories import characters as chars_repo
from backend.database.repositories import relationships as rel_repo
from backend.storage import paths

router = APIRouter(
    prefix="/projects/{project_uuid}/relationships", tags=["relationships"]
)


def _now_iso() -> str:
    return datetime.now(UTC).isoformat()


def _validate_kind(kind: str) -> None:
    if kind not in KINDS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid kind {kind!r}. Allowed: {list(KINDS)}",
        )


def _load_project_or_404(project_uuid: str) -> None:
    project_dir = paths.get_projects_root() / project_uuid
    if not project_dir.is_dir():
        raise HTTPException(status_code=404, detail=f"Project {project_uuid} not found")


def _ensure_character_exists(
    conn: sqlite3.Connection, project_uuid: str, character_id: str
) -> None:
    row = chars_repo.get(conn, character_id)
    if row is None or row["project_uuid"] != project_uuid:
        raise HTTPException(
            status_code=400, detail=f"Character {character_id} not found in project"
        )


@router.get("", response_model=list[RelationshipResponse])
def list_relationships(
    project_uuid: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> list[RelationshipResponse]:
    _load_project_or_404(project_uuid)
    rows = rel_repo.list_by_project(conn, project_uuid)
    return [RelationshipResponse(**r) for r in rows]


@router.post("", response_model=RelationshipResponse, status_code=201)
def create_relationship(
    project_uuid: str,
    body: RelationshipCreateRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> RelationshipResponse:
    _load_project_or_404(project_uuid)
    _validate_kind(body.kind)
    _ensure_character_exists(conn, project_uuid, body.from_character_id)
    _ensure_character_exists(conn, project_uuid, body.to_character_id)
    if body.from_character_id == body.to_character_id:
        raise HTTPException(
            status_code=400, detail="from_character_id and to_character_id must differ"
        )

    rel_id = str(uuid.uuid4())
    now = _now_iso()
    rel_repo.insert(
        conn,
        id=rel_id,
        project_uuid=project_uuid,
        from_character_id=body.from_character_id,
        to_character_id=body.to_character_id,
        kind=body.kind,
        description=body.description,
        bidirectional=1 if body.bidirectional else 0,
        created_at=now,
        updated_at=now,
    )
    row = rel_repo.get(conn, rel_id)
    assert row is not None
    return RelationshipResponse(**row)


@router.patch("/{relationship_id}", response_model=RelationshipResponse)
def update_relationship(
    project_uuid: str,
    relationship_id: str,
    body: RelationshipUpdateRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> RelationshipResponse:
    _load_project_or_404(project_uuid)
    row = rel_repo.get(conn, relationship_id)
    if row is None or row["project_uuid"] != project_uuid:
        raise HTTPException(
            status_code=404, detail=f"Relationship {relationship_id} not found"
        )
    if body.kind is not None:
        _validate_kind(body.kind)

    rel_repo.update(
        conn,
        relationship_id,
        kind=body.kind,
        description=body.description,
        bidirectional=(1 if body.bidirectional else 0) if body.bidirectional is not None else None,
        updated_at=_now_iso(),
    )
    row = rel_repo.get(conn, relationship_id)
    assert row is not None
    return RelationshipResponse(**row)


@router.delete("/{relationship_id}", status_code=204)
def delete_relationship(
    project_uuid: str,
    relationship_id: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> None:
    _load_project_or_404(project_uuid)
    row = rel_repo.get(conn, relationship_id)
    if row is None or row["project_uuid"] != project_uuid:
        raise HTTPException(
            status_code=404, detail=f"Relationship {relationship_id} not found"
        )
    rel_repo.delete(conn, relationship_id)