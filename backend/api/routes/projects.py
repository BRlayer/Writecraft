"""Project endpoints.

Creation, listing, reading, updating and status transitions. Status changes
go through dedicated endpoints so the manifest update is explicit. Reindexing
is exposed both per-project and globally for recovery and dev workflows.

Error codes:
- 404: project uuid not found.
- 409: operation conflicts with current state (not used for idempotent ops).
- 422: request validation (FastAPI default for Pydantic errors).
- 500: unexpected filesystem/DB error.
"""

from __future__ import annotations

import sqlite3

from fastapi import APIRouter, Depends, HTTPException, Query

from backend.api.dependencies import get_db
from backend.api.schemas.project import (
    CreateFolderRequest,
    DocumentSummary,
    FolderInfo,
    ProjectCreateRequest,
    ProjectResponse,
    ProjectUpdateRequest,
    ReindexResponse,
)
from backend.api.schemas.trash import (
    OperationResponse,
    PermanentDeleteRequest,
)
from backend.api.schemas.version import RecoveryOrphan
from backend.core.projects import completion as completion_mod
from backend.core.projects import folders as folders_mod
from backend.core.projects import project as project_mod
from backend.core.projects import trash as trash_mod
from backend.core.projects.project import Project
from backend.database.repositories import documents as documents_repo
from backend.database.repositories import trash as trash_repo
from backend.services import indexing
from backend.storage import paths, recovery_storage
from backend.core.gamification import achievements as ach_mod

router = APIRouter(prefix="/projects", tags=["projects"])


# ---------- Helpers ----------


def _load_project_or_404(uuid: str) -> Project:
    project_dir = paths.get_projects_root() / uuid
    if not project_dir.is_dir():
        raise HTTPException(status_code=404, detail=f"Project {uuid} not found")
    return project_mod.read_project(project_dir)


def _summary_from_issue(issue: indexing.IndexIssue) -> dict:
    return {
        "kind": issue.kind,
        "path": issue.path,
        "project_uuid": issue.project_uuid,
        "message": issue.message,
    }


def _report_to_response(report: indexing.IndexReport) -> ReindexResponse:
    return ReindexResponse(
        projects_indexed=report.projects_indexed,
        projects_skipped=report.projects_skipped,
        projects_removed=report.projects_removed,
        documents_indexed=report.documents_indexed,
        documents_skipped=report.documents_skipped,
        documents_removed=report.documents_removed,
        issues=[_summary_from_issue(i) for i in report.issues],
    )


def _project_response(
    proj: Project,
    *,
    include_documents: bool = False,
    conn: sqlite3.Connection | None = None,
) -> ProjectResponse:
    if proj.manifest is None:
        return ProjectResponse(
            uuid=proj.uuid,
            valid=False,
            error=proj.error,
            path=proj.uuid,
        )

    m = proj.manifest
    word_goal = m.settings.get("word_goal") if m.settings else None

    docs: list[DocumentSummary] | None = None
    if include_documents and conn is not None:
        rows = documents_repo.list_by_project(conn, proj.uuid)
        docs = [
            DocumentSummary(
                uuid=r["uuid"],
                path=r["path"],
                title=r["title"],
                format=r["format"],
                word_count=r["word_count"],
                updated_at=r["updated_at"],
            )
            for r in rows
        ]

    return ProjectResponse(
        uuid=proj.uuid,
        name=m.name,
        type=m.type,
        template=m.template,
        description=m.description,
        objective=m.objective,
        status=m.status,
        word_goal=word_goal,
        created_at=m.created_at,
        updated_at=m.updated_at,
        valid=True,
        error=None,
        path=proj.uuid,
        documents=docs,
    )


# ---------- Endpoints ----------


@router.get("", response_model=list[ProjectResponse])
def list_projects(
    status: str | None = Query(default=None),
    conn: sqlite3.Connection = Depends(get_db),
) -> list[ProjectResponse]:
    """List all projects discovered from the filesystem.

    Invalid projects are included with valid=False so the UI can surface them.
    Optional status filter applies only to valid projects.
    """
    projects = project_mod.list_projects()
    result: list[ProjectResponse] = []
    for proj in projects:
        resp = _project_response(proj)
        if status is not None:
            if not resp.valid or resp.status != status:
                continue
        result.append(resp)
    return result


@router.post("", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreateRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> ProjectResponse:
    """Create a new project and index it immediately."""
    try:
        proj = project_mod.create_project(
            name=body.name,
            type=body.type,
            template=body.template,
            description=body.description,
            objective=body.objective,
            settings=body.settings,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    indexing.index_project(conn, proj)
    return _project_response(proj)


@router.get("/{uuid}", response_model=ProjectResponse)
def get_project(
    uuid: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> ProjectResponse:
    """Read a project and its indexed documents."""
    proj = _load_project_or_404(uuid)
    return _project_response(proj, include_documents=True, conn=conn)


@router.patch("/{uuid}", response_model=ProjectResponse)
def update_project(
    uuid: str,
    body: ProjectUpdateRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> ProjectResponse:
    """Update mutable fields (name, description, objective, template, settings)."""
    proj = _load_project_or_404(uuid)
    if proj.manifest is None:
        raise HTTPException(
            status_code=409,
            detail=f"Project {uuid} has no valid manifest and cannot be updated",
        )

    manifest = proj.manifest
    if body.name is not None:
        manifest.name = body.name.strip()
    if body.description is not None:
        manifest.description = body.description
    if body.objective is not None:
        manifest.objective = body.objective
    if body.template is not None:
        manifest.template = body.template
    if body.settings is not None:
        manifest.settings = body.settings

    proj = project_mod.save_manifest(proj, manifest)
    indexing.index_project(conn, proj)
    return _project_response(proj)


@router.post("/{uuid}/archive", response_model=ProjectResponse)
def archive_project(
    uuid: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> ProjectResponse:
    """Set status to 'archived'. Idempotent."""
    proj = _load_project_or_404(uuid)
    if proj.manifest is None:
        raise HTTPException(status_code=409, detail="Invalid manifest")
    if proj.manifest.status != "archived":
        proj.manifest.status = "archived"
        proj = project_mod.save_manifest(proj, proj.manifest)
        indexing.index_project(conn, proj)
    return _project_response(proj)


@router.post("/{uuid}/unarchive", response_model=ProjectResponse)
def unarchive_project(
    uuid: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> ProjectResponse:
    """Set status to 'active'. Idempotent."""
    proj = _load_project_or_404(uuid)
    if proj.manifest is None:
        raise HTTPException(status_code=409, detail="Invalid manifest")
    if proj.manifest.status != "active":
        proj.manifest.status = "active"
        proj = project_mod.save_manifest(proj, proj.manifest)
        indexing.index_project(conn, proj)
    return _project_response(proj)


@router.post("/{uuid}/reindex", response_model=ReindexResponse)
def reindex_project(
    uuid: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> ReindexResponse:
    """Force reindex of a single project."""
    proj = _load_project_or_404(uuid)
    report = indexing.index_project(conn, proj)
    return _report_to_response(report)


@router.post("/reindex", response_model=ReindexResponse)
def reindex_all(conn: sqlite3.Connection = Depends(get_db)) -> ReindexResponse:
    """Force reindex of every project. Useful after manual filesystem edits."""
    report = indexing.index_all(conn)
    return _report_to_response(report)

@router.post("/{uuid}/reopen", response_model=ProjectResponse)
def reopen_project(
    uuid: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> ProjectResponse:
    """Set status to 'active' from 'completed' / 'archived'. Idempotent."""
    proj = _load_project_or_404(uuid)
    if proj.manifest is None:
        raise HTTPException(status_code=409, detail="Invalid manifest")
    if proj.manifest.status != "active":
        proj.manifest.status = "active"
        proj = project_mod.save_manifest(proj, proj.manifest)
        indexing.index_project(conn, proj)
    return _project_response(proj)

@router.get("/{uuid}/documents", response_model=list[DocumentSummary])
def list_project_documents(
    uuid: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> list[DocumentSummary]:
    """List indexed documents for a project."""
    _load_project_or_404(uuid)  # 404 if project doesn't exist
    rows = documents_repo.list_by_project(conn, uuid)
    return [
        DocumentSummary(
            uuid=r["uuid"],
            path=r["path"],
            title=r["title"],
            format=r["format"],
            word_count=r["word_count"],
            updated_at=r["updated_at"],
        )
        for r in rows
    ]

@router.post("/{uuid}/trash", response_model=OperationResponse)
def move_project_to_trash(
    uuid: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> OperationResponse:
    """Move a project to the trash. Recoverable via /restore."""
    _load_project_or_404(uuid)  # 404 if not in place

    try:
        entry = trash_mod.move_to_trash(uuid)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except FileExistsError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc

    trash_repo.upsert(
        conn,
        uuid=entry.uuid,
        kind=entry.kind,
        original_path=entry.original_path,
        trashed_at=entry.trashed_at,
    )
    # Drop from the active index.
    conn.execute("DELETE FROM projects WHERE uuid = ?", (uuid,))

    return OperationResponse(uuid=uuid, status="trashed")


@router.post("/{uuid}/restore", response_model=OperationResponse)
def restore_project(
    uuid: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> OperationResponse:
    """Restore a project from the trash to its original location."""
    try:
        trash_mod.restore_from_trash(uuid)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except FileExistsError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc

    trash_repo.delete(conn, uuid)
    proj = project_mod.read_project(paths.get_projects_root() / uuid)
    indexing.index_project(conn, proj)

    return OperationResponse(uuid=uuid, status="active")


@router.post("/{uuid}/detach", response_model=OperationResponse)
def detach_project(
    uuid: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> OperationResponse:
    """Detach: move the project out of the active set without deleting it.

    The project directory is moved to <projects_root>/detached/<uuid>/ and
    Writecraft stops managing it. No endpoint re-attaches; that is a manual
    operation.
    """
    _load_project_or_404(uuid)

    try:
        trash_mod.detach(uuid)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except FileExistsError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc

    conn.execute("DELETE FROM projects WHERE uuid = ?", (uuid,))
    return OperationResponse(uuid=uuid, status="detached")


@router.delete("/{uuid}", response_model=OperationResponse)
def delete_project_permanently(
    uuid: str,
    body: PermanentDeleteRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> OperationResponse:
    """Permanently delete a trashed project. Irreversible.

    The project must already be in the trash (use /trash first). Confirmation
    is mandatory.
    """
    if not body.confirm:
        raise HTTPException(
            status_code=400,
            detail="Permanent delete requires {\"confirm\": true}",
        )

    try:
        trash_mod.permanent_delete(uuid)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    trash_repo.delete(conn, uuid)
    conn.execute("DELETE FROM projects WHERE uuid = ?", (uuid,))

    return OperationResponse(uuid=uuid, status="deleted")


@router.get("/{uuid}/recovery", response_model=list[RecoveryOrphan])
def list_project_recovery(
    uuid: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> list[RecoveryOrphan]:
    """List recovery files for a project. The frontend decides which are orphans."""
    _load_project_or_404(uuid)  # raises 404 if project doesn't exist
    project_dir = paths.get_projects_root() / uuid

    orphans: list[RecoveryOrphan] = []
    for doc_uuid, info in recovery_storage.list_recovery(project_dir):
        row = documents_repo.get(conn, doc_uuid)
        orphans.append(
            RecoveryOrphan(
                doc_uuid=doc_uuid,
                modified_at=info.modified_at,
                size_bytes=info.size_bytes,
                doc_path=row["path"] if row else None,
            )
        )
    return orphans


@router.post("/{uuid}/complete", response_model=ProjectResponse)
def complete_project(
    uuid: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> ProjectResponse:
    """Mark a project as completed and award IP by total length."""
    proj = _load_project_or_404(uuid)
    if proj.manifest is None:
        raise HTTPException(status_code=409, detail="Invalid manifest")
    try:
        updated, ip = completion_mod.complete_project(conn, proj)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    # Reindex so the SQLite projects table reflects the new status. The
    # achievement evaluator reads total_completed_projects from the DB, not
    # from the manifest, so this must run before evaluate_all.
    indexing.index_project(conn, updated)
    # Evaluate achievements: the project is now completed and counts toward
    # the "Finisher" family.
    ach_mod.evaluate_all(conn)

    return _project_response(updated)

@router.post("/{uuid}/folders", response_model=FolderInfo, status_code=201)
def create_folder(
    uuid: str,
    body: CreateFolderRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> FolderInfo:
    _load_project_or_404(uuid)  # raises 404 if project doesn't exist
    project_dir = paths.get_projects_root() / uuid
    try:
        rel = folders_mod.create_folder(project_dir, body.name, parent=body.parent)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return FolderInfo(path=rel)


@router.get("/{uuid}/folders", response_model=list[FolderInfo])
def list_folders(
    uuid: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> list[FolderInfo]:
    _load_project_or_404(uuid)
    project_dir = paths.get_projects_root() / uuid
    return [FolderInfo(path=p) for p in folders_mod.list_folders(project_dir)]

@router.delete("/{uuid}/folders/{path:path}", response_model=FolderInfo)
def delete_folder(
    uuid: str,
    path: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> FolderInfo:
    proj = _load_project_or_404(uuid)
    project_dir = paths.get_projects_root() / uuid
    try:
        trash_path = folders_mod.delete_folder(project_dir, path)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    # Reindex so documents inside the deleted folder are removed from the index.
    indexing.index_project(conn, proj)

    return FolderInfo(path=trash_path)