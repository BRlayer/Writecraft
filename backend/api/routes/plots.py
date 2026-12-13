"""Plot Manager endpoints (project-scoped)."""

from __future__ import annotations

import sqlite3
import uuid
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException

from backend.api.dependencies import get_db
from backend.api.schemas.plot import (
    STATUSES,
    PlotCreateRequest,
    PlotResponse,
    PlotUpdateRequest,
)
from backend.database.repositories import plots as plots_repo
from backend.storage import paths

router = APIRouter(prefix="/projects/{project_uuid}/plots", tags=["plots"])


def _now_iso() -> str:
    return datetime.now(UTC).isoformat()


def _validate_status(status: str) -> None:
    if status not in STATUSES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status {status!r}. Allowed: {list(STATUSES)}",
        )


def _load_project_or_404(project_uuid: str) -> None:
    project_dir = paths.get_projects_root() / project_uuid
    if not project_dir.is_dir():
        raise HTTPException(status_code=404, detail=f"Project {project_uuid} not found")


@router.get("", response_model=list[PlotResponse])
def list_plots(
    project_uuid: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> list[PlotResponse]:
    _load_project_or_404(project_uuid)
    rows = plots_repo.list_by_project(conn, project_uuid)
    return [PlotResponse(**r) for r in rows]


@router.post("", response_model=PlotResponse, status_code=201)
def create_plot(
    project_uuid: str,
    body: PlotCreateRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> PlotResponse:
    _load_project_or_404(project_uuid)
    _validate_status(body.status)
    plot_id = str(uuid.uuid4())
    now = _now_iso()
    plots_repo.insert(
        conn,
        id=plot_id,
        project_uuid=project_uuid,
        title=body.title.strip(),
        description=body.description,
        status=body.status,
        order_index=body.order_index,
        created_at=now,
        updated_at=now,
    )
    row = plots_repo.get(conn, plot_id)
    assert row is not None
    return PlotResponse(**row)


@router.get("/{plot_id}", response_model=PlotResponse)
def get_plot(
    project_uuid: str,
    plot_id: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> PlotResponse:
    _load_project_or_404(project_uuid)
    row = plots_repo.get(conn, plot_id)
    if row is None or row["project_uuid"] != project_uuid:
        raise HTTPException(status_code=404, detail=f"Plot {plot_id} not found")
    return PlotResponse(**row)


@router.patch("/{plot_id}", response_model=PlotResponse)
def update_plot(
    project_uuid: str,
    plot_id: str,
    body: PlotUpdateRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> PlotResponse:
    _load_project_or_404(project_uuid)
    row = plots_repo.get(conn, plot_id)
    if row is None or row["project_uuid"] != project_uuid:
        raise HTTPException(status_code=404, detail=f"Plot {plot_id} not found")
    if body.status is not None:
        _validate_status(body.status)
    plots_repo.update(
        conn,
        plot_id,
        title=body.title,
        description=body.description,
        status=body.status,
        order_index=body.order_index,
        updated_at=_now_iso(),
    )
    row = plots_repo.get(conn, plot_id)
    assert row is not None
    return PlotResponse(**row)


@router.delete("/{plot_id}", status_code=204)
def delete_plot(
    project_uuid: str,
    plot_id: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> None:
    _load_project_or_404(project_uuid)
    row = plots_repo.get(conn, plot_id)
    if row is None or row["project_uuid"] != project_uuid:
        raise HTTPException(status_code=404, detail=f"Plot {plot_id} not found")
    plots_repo.delete(conn, plot_id)