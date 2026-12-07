"""Filesystem → SQLite indexer.

SQLite is an index, not the source of truth (PROJECT.md §13). This module
walks the filesystem, upserts what it finds, and removes index rows that no
longer correspond to files. It never invents data: a missing sidecar means the
document is reported but not indexed (no UUID invented, §16.5).
"""

from __future__ import annotations

import sqlite3
from dataclasses import dataclass, field
from pathlib import Path

from backend.core.projects import project as project_mod
from backend.core.projects.project import Project
from backend.database.repositories import documents as documents_repo
from backend.database.repositories import projects as projects_repo
from backend.storage import markdown, paths, sidecar

# Only these project subfolders are indexed in Etapa 1. The rest will be
# handled when Writer's Toolkit features land (Etapa 6+).
#INDEXED_SUBFOLDERS: tuple[str, ...] = ("Documents", "Notes")


@dataclass
class IndexIssue:
    """One inconsistency found during indexing."""

    kind: str  # invalid_manifest | sidecar_missing | sidecar_invalid | uuid_mismatch
    path: str
    message: str
    project_uuid: str | None = None


@dataclass
class IndexReport:
    projects_indexed: int = 0
    projects_skipped: int = 0
    projects_removed: int = 0
    documents_indexed: int = 0
    documents_skipped: int = 0
    documents_removed: int = 0
    issues: list[IndexIssue] = field(default_factory=list)


def _iter_document_files(project_dir: Path) -> list[Path]:
    """Yield .md files anywhere in the project except .writecraft/."""
    result: list[Path] = []
    for md in project_dir.rglob("*.md"):
        rel = md.relative_to(project_dir)
        # Skip anything inside .writecraft/ (versions, trash, recovery).
        if rel.parts and rel.parts[0] == ".writecraft":
            continue
        result.append(md)
    return sorted(result)


def _word_count(text: str) -> int:
    return len(text.split())


def _index_one_document(
    conn: sqlite3.Connection,
    project_uuid: str,
    project_dir: Path,
    md_path: Path,
    report: IndexReport,
) -> str | None:
    """Index a single .md. Returns its uuid if indexed, else None."""
    rel_path = str(md_path.relative_to(project_dir)).replace("\\", "/")

    if not sidecar.sidecar_exists(md_path):
        report.documents_skipped += 1
        report.issues.append(
            IndexIssue(
                kind="sidecar_missing",
                path=rel_path,
                project_uuid=project_uuid,
                message=f"No sidecar for {rel_path}",
            )
        )
        return None

    try:
        sc = sidecar.read_sidecar(md_path)
    except Exception as exc:
        report.documents_skipped += 1
        report.issues.append(
            IndexIssue(
                kind="sidecar_invalid",
                path=rel_path,
                project_uuid=project_uuid,
                message=f"Invalid sidecar for {rel_path}: {exc}",
            )
        )
        return None

    try:
        content = markdown.read_markdown(md_path)
        actual_hash = markdown.markdown_sha256(md_path)
    except Exception as exc:
        report.documents_skipped += 1
        report.issues.append(
            IndexIssue(
                kind="sidecar_invalid",
                path=rel_path,
                project_uuid=project_uuid,
                message=f"Could not read {rel_path}: {exc}",
            )
        )
        return None

    # If the sidecar's stored hash differs from the file, keep the file's hash
    # in the index (the file is the source of truth). The stale-sidecar state
    # is the editor's concern (Etapa 2: conflict resolution).
    content_hash = actual_hash

    documents_repo.upsert(
        conn,
        uuid=sc.id,
        project_uuid=project_uuid,
        path=rel_path,
        title=sc.title,
        format=sc.format,
        content_hash=content_hash,
        word_count=_word_count(content),
        created_at=sc.created_at,
        updated_at=sc.updated_at,
    )
    report.documents_indexed += 1
    return sc.id


def index_project(conn: sqlite3.Connection, project: Project) -> IndexReport:
    """Index a single project and its documents.

    - Invalid projects are reported, not indexed.
    - Documents without a valid sidecar are reported, not indexed.
    - Documents whose uuid is no longer on disk are removed from the index.
    """
    report = IndexReport()

    if not project.is_valid or project.manifest is None:
        report.projects_skipped += 1
        report.issues.append(
            IndexIssue(
                kind="invalid_manifest",
                path=str(project.dir),
                project_uuid=project.uuid,
                message=project.error or "Unknown manifest error",
            )
        )
        return report

    manifest = project.manifest
    projects_repo.insert(conn, manifest, manifest.id)
    report.projects_indexed += 1

    # Index documents present on disk.
    seen_uuids: set[str] = set()
    for md_path in _iter_document_files(project.dir):
        doc_uuid = _index_one_document(
            conn, project.uuid, project.dir, md_path, report
        )
        if doc_uuid is not None:
            seen_uuids.add(doc_uuid)

    # Remove documents whose uuid is no longer on disk for this project.
    indexed_uuids = documents_repo.list_uuids_for_project(conn, project.uuid)
    for stale_uuid in indexed_uuids - seen_uuids:
        documents_repo.delete(conn, stale_uuid)
        report.documents_removed += 1

    return report


def index_all(conn: sqlite3.Connection) -> IndexReport:
    """Synchronize the index with the filesystem.

    - Upsert projects and documents found on disk.
    - Remove index rows whose files no longer exist.
    - Report inconsistencies; do not hide them.
    """
    merged = IndexReport()
    projects = project_mod.list_projects()
    seen_project_uuids: set[str] = set()

    for proj in projects:
        report = index_project(conn, proj)
        merged.projects_indexed += report.projects_indexed
        merged.projects_skipped += report.projects_skipped
        merged.documents_indexed += report.documents_indexed
        merged.documents_skipped += report.documents_skipped
        merged.documents_removed += report.documents_removed
        merged.issues.extend(report.issues)
        if proj.is_valid:
            seen_project_uuids.add(proj.uuid)

    # Remove project rows whose directory no longer exists (cascade removes docs).
    indexed_project_uuids = projects_repo.list_uuids(conn)
    for stale_uuid in indexed_project_uuids - seen_project_uuids:
        projects_repo.delete(conn, stale_uuid)
        merged.projects_removed += 1

    return merged


def rebuild_index(conn: sqlite3.Connection) -> IndexReport:
    """Wipe index rows and rebuild from filesystem.

    Only wipes the index tables; schema and other tables are untouched.
    """
    conn.execute("DELETE FROM documents")
    conn.execute("DELETE FROM projects")
    return index_all(conn)


# Re-exported so callers don't need to import paths separately.
__all__ = [
    "IndexIssue",
    "IndexReport",
    "index_all",
    "index_project",
    "rebuild_index",
    "paths",
]