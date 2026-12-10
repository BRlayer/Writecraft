"""Character Manager endpoints (project-scoped)."""

from __future__ import annotations

import sqlite3
import uuid
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException

from backend.api.dependencies import get_db
from backend.api.schemas.character import (
    ROLES,
    CharacterCreateRequest,
    CharacterResponse,
    CharacterUpdateRequest,
)
from backend.database.repositories import characters as chars_repo
from backend.storage import paths

router = APIRouter(
    prefix="/projects/{project_uuid}/characters", tags=["characters"]
)


def _now_iso() -> str:
    return datetime.now(UTC).isoformat()


def _validate_role(role: str) -> None:
    if role not in ROLES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid role {role!r}. Allowed: {list(ROLES)}",
        )


def _load_project_or_404(project_uuid: str) -> None:
    project_dir = paths.get_projects_root() / project_uuid
    if not project_dir.is_dir():
        raise HTTPException(status_code=404, detail=f"Project {project_uuid} not found")


@router.get("", response_model=list[CharacterResponse])
def list_characters(
    project_uuid: str,
    role: str | None = None,
    conn: sqlite3.Connection = Depends(get_db),
) -> list[CharacterResponse]:
    _load_project_or_404(project_uuid)
    if role is not None:
        _validate_role(role)
    rows = chars_repo.list_by_project(conn, project_uuid, role=role)
    return [CharacterResponse(**r) for r in rows]


@router.post("", response_model=CharacterResponse, status_code=201)
def create_character(
    project_uuid: str,
    body: CharacterCreateRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> CharacterResponse:
    _load_project_or_404(project_uuid)
    _validate_role(body.role)

    character_id = str(uuid.uuid4())
    now = _now_iso()
    chars_repo.insert(
        conn,
        id=character_id,
        project_uuid=project_uuid,
        name=body.name.strip(),
        role=body.role,
        description=body.description,
        age=body.age,
        appearance=body.appearance,
        motivation=body.motivation,
        background=body.background,
        notes=body.notes,
        created_at=now,
        updated_at=now,
    )
    row = chars_repo.get(conn, character_id)
    assert row is not None
    return CharacterResponse(**row)


@router.get("/{character_id}", response_model=CharacterResponse)
def get_character(
    project_uuid: str,
    character_id: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> CharacterResponse:
    _load_project_or_404(project_uuid)
    row = chars_repo.get(conn, character_id)
    if row is None or row["project_uuid"] != project_uuid:
        raise HTTPException(status_code=404, detail=f"Character {character_id} not found")
    return CharacterResponse(**row)


@router.patch("/{character_id}", response_model=CharacterResponse)
def update_character(
    project_uuid: str,
    character_id: str,
    body: CharacterUpdateRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> CharacterResponse:
    _load_project_or_404(project_uuid)
    row = chars_repo.get(conn, character_id)
    if row is None or row["project_uuid"] != project_uuid:
        raise HTTPException(status_code=404, detail=f"Character {character_id} not found")
    if body.role is not None:
        _validate_role(body.role)

    chars_repo.update(
        conn,
        character_id,
        name=body.name,
        role=body.role,
        description=body.description,
        age=body.age,
        appearance=body.appearance,
        motivation=body.motivation,
        background=body.background,
        notes=body.notes,
        updated_at=_now_iso(),
    )
    row = chars_repo.get(conn, character_id)
    assert row is not None
    return CharacterResponse(**row)


@router.delete("/{character_id}", status_code=204)
def delete_character(
    project_uuid: str,
    character_id: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> None:
    _load_project_or_404(project_uuid)
    row = chars_repo.get(conn, character_id)
    if row is None or row["project_uuid"] != project_uuid:
        raise HTTPException(status_code=404, detail=f"Character {character_id} not found")
    chars_repo.delete(conn, character_id)