"""Document endpoints: read, create, save, rename, delete.

Project-scoped. Conflicts are surfaced as 409 with the current hash so the
client can decide (reload / keep local / copy). No file watcher in Etapa 2;
detection is pull-based via hash comparison.
"""

from __future__ import annotations

import sqlite3

from fastapi import APIRouter, Depends, HTTPException

from backend.api.dependencies import get_db
from backend.api.schemas.document import (
    DocumentCreateRequest,
    DocumentDeleteRequest,
    DocumentOperationResponse,
    DocumentRenameRequest,
    DocumentResponse,
    DocumentSaveRequest,
)
from backend.api.schemas.version import (
    CreateVersionRequest,
    RecoveryContent,
    RestoreResponse,
    VersionContent,
    VersionSummary,
    WriteRecoveryRequest,
)
from backend.core.documents import service as doc_service
from backend.core.projects import project as project_mod
from backend.storage import document as doc_storage
from backend.storage import paths, recovery_storage, version_storage

router = APIRouter(prefix="/projects/{project_uuid}/documents", tags=["documents"])


def _load_project_or_404(uuid: str) -> project_mod.Project:
    project_dir = paths.get_projects_root() / uuid
    if not project_dir.is_dir():
        raise HTTPException(status_code=404, detail=f"Project {uuid} not found")
    return project_mod.read_project(project_dir)


def _to_response(
    project_uuid: str,
    rel_path: str,
    doc: doc_storage.Document,
) -> DocumentResponse:
    sc = doc.sidecar
    assert sc is not None
    return DocumentResponse(
        uuid=sc.id,
        project_uuid=project_uuid,
        path=rel_path,
        title=sc.title,
        format=sc.format,
        content=doc.content,
        content_hash=sc.content_hash or "",
        word_count=len(doc.content.split()),
        created_at=sc.created_at,
        updated_at=sc.updated_at,
    )


@router.get("/{doc_uuid}", response_model=DocumentResponse)
def get_document(
    project_uuid: str,
    doc_uuid: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> DocumentResponse:
    _load_project_or_404(project_uuid)
    try:
        loc = doc_service.resolve_document(conn, project_uuid, doc_uuid)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    doc = doc_storage.read_document(loc.path)
    if doc.sidecar_missing:
        raise HTTPException(
            status_code=409,
            detail=f"Document {doc_uuid} has no sidecar; reconcile before reading",
        )
    return _to_response(project_uuid, loc.rel_path, doc)


@router.post("", response_model=DocumentResponse, status_code=201)
def create_document(
    project_uuid: str,
    body: DocumentCreateRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> DocumentResponse:
    _load_project_or_404(project_uuid)
    try:
        doc = doc_service.create_document(
            conn,
            project_uuid,
            title=body.title,
            content=body.content,
            folder=body.folder,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    project_dir = paths.get_projects_root() / project_uuid
    rel = str(doc.path.relative_to(project_dir)).replace("\\", "/")
    return _to_response(project_uuid, rel, doc)


@router.put("/{doc_uuid}", response_model=DocumentResponse)
def save_document(
    project_uuid: str,
    doc_uuid: str,
    body: DocumentSaveRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> DocumentResponse:
    _load_project_or_404(project_uuid)
    try:
        doc = doc_service.save_document(
            conn,
            project_uuid,
            doc_uuid,
            content=body.content,
            expected_hash=body.expected_hash,
        )
    except doc_service.HashMismatchError as exc:
        raise HTTPException(
            status_code=409,
            detail={
                "message": "Content has changed on disk since you loaded it",
                "current_hash": exc.current_hash,
            },
        ) from exc
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    
    # Heartbeat the active session for this document (best-effort).
    from backend.core.sessions import service as sessions_service
    active = sessions_service.get_active_for_document(conn, doc_uuid)
    if active is not None:
        try:
            sessions_service.heartbeat(conn, active.id)
        except Exception:
            pass

    # Evaluate active challenges (best-effort; never fail the save).
    try:
        from backend.core.gamification import challenges as ch_mod
        ch_mod.evaluate_active(conn)
    except Exception:
        pass

    # Update the active session's progress so Today reflects live word count.
    try:
        from backend.core.sessions import service as sessions_service
        sessions_service.update_active_session_progress(conn, doc_uuid)
    except Exception:
        pass


    loc = doc_service.resolve_document(conn, project_uuid, doc_uuid)
    return _to_response(project_uuid, loc.rel_path, doc)


@router.patch("/{doc_uuid}", response_model=DocumentResponse)
def rename_document(
    project_uuid: str,
    doc_uuid: str,
    body: DocumentRenameRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> DocumentResponse:
    _load_project_or_404(project_uuid)
    try:
        doc = doc_service.rename_document(
            conn, project_uuid, doc_uuid, new_title=body.title
        )
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except FileExistsError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc

    loc = doc_service.resolve_document(conn, project_uuid, doc_uuid)
    return _to_response(project_uuid, loc.rel_path, doc)


@router.delete("/{doc_uuid}", response_model=DocumentOperationResponse)
def delete_document(
    project_uuid: str,
    doc_uuid: str,
    body: DocumentDeleteRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> DocumentOperationResponse:
    _load_project_or_404(project_uuid)
    if not body.confirm:
        raise HTTPException(
            status_code=400,
            detail='Delete requires {"confirm": true}',
        )

    try:
        trash_rel = doc_service.delete_document(conn, project_uuid, doc_uuid)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except FileExistsError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc

    return DocumentOperationResponse(
        uuid=doc_uuid, status="deleted", detail=trash_rel
    )

# ---------- Versions ----------


@router.get("/{doc_uuid}/versions", response_model=list[VersionSummary])
def list_document_versions(
    project_uuid: str,
    doc_uuid: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> list[VersionSummary]:
    _load_project_or_404(project_uuid)
    # 404 if doc not indexed
    doc_service.resolve_document(conn, project_uuid, doc_uuid)
    project_dir = paths.get_projects_root() / project_uuid
    versions = version_storage.list_versions(project_dir, doc_uuid)
    return [
        VersionSummary(id=v.id, created_at=v.created_at, size_bytes=v.size_bytes)
        for v in versions
    ]


@router.post("/{doc_uuid}/versions", response_model=VersionSummary, status_code=201)
def create_document_version(
    project_uuid: str,
    doc_uuid: str,
    body: CreateVersionRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> VersionSummary:
    _load_project_or_404(project_uuid)
    try:
        info = doc_service.create_version_for_document(
            conn, project_uuid, doc_uuid, explicit_content=body.content
        )
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return VersionSummary(
        id=info.id, created_at=info.created_at, size_bytes=info.size_bytes
    )


@router.get(
    "/{doc_uuid}/versions/{version_id}", response_model=VersionContent
)
def get_document_version(
    project_uuid: str,
    doc_uuid: str,
    version_id: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> VersionContent:
    _load_project_or_404(project_uuid)
    doc_service.resolve_document(conn, project_uuid, doc_uuid)
    project_dir = paths.get_projects_root() / project_uuid
    try:
        content = version_storage.read_version(project_dir, doc_uuid, version_id)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return VersionContent(id=version_id, created_at=version_id, content=content)


@router.post(
    "/{doc_uuid}/versions/{version_id}/restore",
    response_model=RestoreResponse,
)
def restore_document_version(
    project_uuid: str,
    doc_uuid: str,
    version_id: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> RestoreResponse:
    _load_project_or_404(project_uuid)
    try:
        new_hash, pre_id = doc_service.restore_version_for_document(
            conn, project_uuid, doc_uuid, version_id
        )
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return RestoreResponse(
        doc_uuid=doc_uuid,
        restored_from=version_id,
        content_hash=new_hash,
        new_version_id=pre_id,
    )


# ---------- Recovery ----------


@router.post("/{doc_uuid}/recovery", status_code=204)
def write_document_recovery(
    project_uuid: str,
    doc_uuid: str,
    body: WriteRecoveryRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> None:
    """Write (or overwrite) a recovery file for in-flight content."""
    _load_project_or_404(project_uuid)
    doc_service.resolve_document(conn, project_uuid, doc_uuid)
    project_dir = paths.get_projects_root() / project_uuid
    recovery_storage.write_recovery(project_dir, doc_uuid, body.content)


@router.get("/{doc_uuid}/recovery", response_model=RecoveryContent)
def get_document_recovery(
    project_uuid: str,
    doc_uuid: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> RecoveryContent:
    _load_project_or_404(project_uuid)
    doc_service.resolve_document(conn, project_uuid, doc_uuid)
    project_dir = paths.get_projects_root() / project_uuid
    try:
        content = recovery_storage.read_recovery(project_dir, doc_uuid)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    info = next(
        (i for uid, i in recovery_storage.list_recovery(project_dir) if uid == doc_uuid),
        None,
    )
    return RecoveryContent(
        doc_uuid=doc_uuid,
        content=content,
        modified_at=info.modified_at if info else "",
        size_bytes=info.size_bytes if info else len(content),
    )


@router.delete("/{doc_uuid}/recovery", status_code=204)
def delete_document_recovery(
    project_uuid: str,
    doc_uuid: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> None:
    _load_project_or_404(project_uuid)
    doc_service.resolve_document(conn, project_uuid, doc_uuid)
    project_dir = paths.get_projects_root() / project_uuid
    recovery_storage.delete_recovery(project_dir, doc_uuid)