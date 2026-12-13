"""Location Manager endpoints (project-scoped)."""

from __future__ import annotations

import sqlite3
import uuid
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException

from backend.api.dependencies import get_db
from backend.api.schemas.location import (
    KINDS,
    LocationCreateRequest,
    LocationResponse,
    LocationUpdateRequest,
)
from backend.database.repositories import locations as loc_repo
from backend.storage import paths

router = APIRouter(
    prefix="/projects/{project_uuid}/locations", tags=["locations"]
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


def _ensure_parent_exists(
    conn: sqlite3.Connection, project_uuid: str, parent_id: str
) -> None:
    row = loc_repo.get(conn, parent_id)
    if row is None or row["project_uuid"] != project_uuid:
        raise HTTPException(
            status_code=400, detail=f"Parent location {parent_id} not found in project"
        )


@router.get("", response_model=list[LocationResponse])
def list_locations(
    project_uuid: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> list[LocationResponse]:
    _load_project_or_404(project_uuid)
    rows = loc_repo.list_by_project(conn, project_uuid)
    return [LocationResponse(**r) for r in rows]


@router.post("", response_model=LocationResponse, status_code=201)
def create_location(
    project_uuid: str,
    body: LocationCreateRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> LocationResponse:
    _load_project_or_404(project_uuid)
    _validate_kind(body.kind)
    if body.parent_location_id:
        _ensure_parent_exists(conn, project_uuid, body.parent_location_id)

    loc_id = str(uuid.uuid4())
    now = _now_iso()
    loc_repo.insert(
        conn,
        id=loc_id,
        project_uuid=project_uuid,
        name=body.name.strip(),
        kind=body.kind,
        description=body.description,
        parent_location_id=body.parent_location_id,
        notes=body.notes,
        created_at=now,
        updated_at=now,
    )
    row = loc_repo.get(conn, loc_id)
    assert row is not None
    return LocationResponse(**row)


@router.get("/{location_id}", response_model=LocationResponse)
def get_location(
    project_uuid: str,
    location_id: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> LocationResponse:
    _load_project_or_404(project_uuid)
    row = loc_repo.get(conn, location_id)
    if row is None or row["project_uuid"] != project_uuid:
        raise HTTPException(status_code=404, detail=f"Location {location_id} not found")
    return LocationResponse(**row)


@router.patch("/{location_id}", response_model=LocationResponse)
def update_location(
    project_uuid: str,
    location_id: str,
    body: LocationUpdateRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> LocationResponse:
    _load_project_or_404(project_uuid)
    row = loc_repo.get(conn, location_id)
    if row is None or row["project_uuid"] != project_uuid:
        raise HTTPException(status_code=404, detail=f"Location {location_id} not found")
    if body.kind is not None:
        _validate_kind(body.kind)
    if body.parent_location_id:
        _ensure_parent_exists(conn, project_uuid, body.parent_location_id)
        if body.parent_location_id == location_id:
            raise HTTPException(status_code=400, detail="A location cannot be its own parent")

    loc_repo.update(
        conn,
        location_id,
        name=body.name,
        kind=body.kind,
        description=body.description,
        parent_location_id=body.parent_location_id,
        notes=body.notes,
        clear_parent=body.clear_parent,
        updated_at=_now_iso(),
    )
    row = loc_repo.get(conn, location_id)
    assert row is not None
    return LocationResponse(**row)


@router.delete("/{location_id}", status_code=204)
def delete_location(
    project_uuid: str,
    location_id: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> None:
    _load_project_or_404(project_uuid)
    row = loc_repo.get(conn, location_id)
    if row is None or row["project_uuid"] != project_uuid:
        raise HTTPException(status_code=404, detail=f"Location {location_id} not found")
    loc_repo.delete(conn, location_id)