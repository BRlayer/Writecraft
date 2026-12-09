"""Document service: resolve doc_uuid to disk paths, enforce project boundaries,
and keep the index in sync on mutations.
"""

from __future__ import annotations

import sqlite3
from dataclasses import dataclass
from pathlib import Path

from backend.database.repositories import documents as docs_repo
from backend.storage import document as doc_storage
from backend.storage import paths, sidecar, version_storage

#INDEXED_FOLDERS = ("Documents", "Notes")


@dataclass
class DocumentLocation:
    project_uuid: str
    doc_uuid: str
    path: Path        # absolute path to the .md
    rel_path: str     # relative to project dir, e.g. Documents/Chapter_01.md


def resolve_document(
    conn: sqlite3.Connection,
    project_uuid: str,
    doc_uuid: str,
) -> DocumentLocation:
    """Resolve a doc_uuid to its absolute path via the index.

    Raises LookupError if the document is not indexed. Callers should translate
    that to 404 with a clear message ("reindex required").
    """
    row = docs_repo.get(conn, doc_uuid)
    if row is None or row["project_uuid"] != project_uuid:
        raise LookupError(
            f"Document {doc_uuid} not indexed for project {project_uuid}. "
            f"Reindex the project if the file exists on disk."
        )

    project_dir = paths.get_projects_root() / project_uuid
    md_path = project_dir / row["path"]
    if not md_path.is_file():
        raise LookupError(
            f"Document {doc_uuid} is indexed but missing on disk at {row['path']}."
        )

    return DocumentLocation(
        project_uuid=project_uuid,
        doc_uuid=doc_uuid,
        path=md_path,
        rel_path=row["path"],
    )


def validate_folder(folder: str) -> str:
    """Allow any folder inside the project except .writecraft/."""
    if not folder or not folder.strip():
        raise ValueError("Folder must be non-empty")
    # Normalize separators.
    normalized = folder.replace("\\", "/").strip("/")
    # Reject traversal and .writecraft.
    parts = normalized.split("/")
    if any(p in ("..", "") for p in parts):
        raise ValueError(f"Invalid folder path: {folder!r}")
    if parts[0] == ".writecraft":
        raise ValueError(".writecraft/ is reserved")
    return normalized


def create_document(
    conn: sqlite3.Connection,
    project_uuid: str,
    *,
    title: str,
    content: str = "",
    folder: str = "Documents",
) -> doc_storage.Document:
    """Create a document and index it immediately."""
    validate_folder(folder)
    project_dir = paths.get_projects_root() / project_uuid
    if not project_dir.is_dir():
        raise FileNotFoundError(f"Project {project_uuid} not found")

    target_dir = project_dir / folder
    target_dir.mkdir(exist_ok=True)

    doc = doc_storage.create_document(target_dir, title, content)

    rel_path = str(doc.path.relative_to(project_dir)).replace("\\", "/")
    sc = doc.sidecar
    assert sc is not None
    docs_repo.upsert(
        conn,
        uuid=sc.id,
        project_uuid=project_uuid,
        path=rel_path,
        title=sc.title,
        format=sc.format,
        content_hash=sc.content_hash,
        word_count=len(doc.content.split()),
        created_at=sc.created_at,
        updated_at=sc.updated_at,
    )
    return doc


def save_document(
    conn: sqlite3.Connection,
    project_uuid: str,
    doc_uuid: str,
    *,
    content: str,
    expected_hash: str | None = None,
) -> doc_storage.Document:
    """Save content to an indexed document.

    Raises LookupError if not indexed, FileNotFoundError if missing on disk,
    HashMismatchError if expected_hash doesn't match the current file.
    """
    loc = resolve_document(conn, project_uuid, doc_uuid)
    current_hash = doc_storage.markdown.markdown_sha256(loc.path)

    if expected_hash is not None and expected_hash != current_hash:
        raise HashMismatchError(current_hash=current_hash)

    saved = doc_storage.save_document(loc.path, content)

    sc = saved.sidecar
    assert sc is not None
    docs_repo.upsert(
        conn,
        uuid=sc.id,
        project_uuid=project_uuid,
        path=loc.rel_path,
        title=sc.title,
        format=sc.format,
        content_hash=sc.content_hash,
        word_count=len(saved.content.split()),
        created_at=sc.created_at,
        updated_at=sc.updated_at,
    )
    return saved


def rename_document(
    conn: sqlite3.Connection,
    project_uuid: str,
    doc_uuid: str,
    *,
    new_title: str,
) -> doc_storage.Document:
    """Rename preserving UUID. Raises if target collides."""
    loc = resolve_document(conn, project_uuid, doc_uuid)
    renamed = doc_storage.rename_document(loc.path, new_title)

    project_dir = paths.get_projects_root() / project_uuid
    new_rel = str(renamed.path.relative_to(project_dir)).replace("\\", "/")
    sc = renamed.sidecar
    assert sc is not None
    docs_repo.upsert(
        conn,
        uuid=sc.id,
        project_uuid=project_uuid,
        path=new_rel,
        title=sc.title,
        format=sc.format,
        content_hash=sc.content_hash,
        word_count=len(renamed.content.split()),
        created_at=sc.created_at,
        updated_at=sc.updated_at,
    )
    return renamed


def delete_document(
    conn: sqlite3.Connection,
    project_uuid: str,
    doc_uuid: str,
) -> str:
    """Move the .md and sidecar to <project>/.writecraft/trash/, drop from index.

    Returns the trash path (relative to project dir) for the client to log.
    """
    loc = resolve_document(conn, project_uuid, doc_uuid)

    project_dir = paths.get_projects_root() / project_uuid
    trash_dir = project_dir / ".writecraft" / "trash"
    trash_dir.mkdir(parents=True, exist_ok=True)

    target_md = trash_dir / loc.path.name
    target_sc = trash_dir / (loc.path.name + sidecar.SIDECAR_SUFFIX)

    # If a file with the same name already exists in the trash, suffix it with
    # a timestamp so both versions are preserved.
    if target_md.exists() or target_sc.exists():
        from datetime import UTC, datetime
        timestamp = datetime.now(UTC).strftime("%Y%m%dT%H%M%S")
        stem = loc.path.stem
        suffix = loc.path.suffix
        n = 0
        while True:
            candidate_stem = f"{stem}-{timestamp}" if n == 0 else f"{stem}-{timestamp}-{n}"
            candidate_md = trash_dir / f"{candidate_stem}{suffix}"
            candidate_sc = trash_dir / f"{candidate_stem}{suffix}{sidecar.SIDECAR_SUFFIX}"
            if not candidate_md.exists() and not candidate_sc.exists():
                target_md = candidate_md
                target_sc = candidate_sc
                break
            n += 1

    loc.path.rename(target_md)
    sc_path = sidecar.sidecar_path_for(loc.path)
    if sc_path.is_file():
        sc_path.rename(target_sc)

    docs_repo.delete(conn, doc_uuid)
    return str(target_md.relative_to(project_dir)).replace("\\", "/")


class HashMismatchError(Exception):
    def __init__(self, current_hash: str):
        super().__init__("Content hash mismatch")
        self.current_hash = current_hash


def create_version_for_document(
    conn: sqlite3.Connection,
    project_uuid: str,
    doc_uuid: str,
    *,
    explicit_content: str | None = None,
) -> version_storage.VersionInfo:
    """Create a version from the current file content (or explicit content)."""
    loc = resolve_document(conn, project_uuid, doc_uuid)
    project_dir = paths.get_projects_root() / project_uuid

    content = explicit_content
    if content is None:
        content = doc_storage.markdown.read_markdown(loc.path)
    return version_storage.create_version(project_dir, doc_uuid, content)


def restore_version_for_document(
    conn: sqlite3.Connection,
    project_uuid: str,
    doc_uuid: str,
    version_id: str,
) -> tuple[str, str]:
    """Restore a version, creating a version of the current state first.

    Returns (new_content_hash, new_version_id_of_pre_restore).
    """
    loc = resolve_document(conn, project_uuid, doc_uuid)
    project_dir = paths.get_projects_root() / project_uuid

    # Read the version content BEFORE touching the current file.
    version_content = version_storage.read_version(project_dir, doc_uuid, version_id)

    # Snapshot current state as a version so the restore is reversible.
    current_content = doc_storage.markdown.read_markdown(loc.path)
    pre_restore = version_storage.create_version(project_dir, doc_uuid, current_content)

    # Save the version content into the live document.
    saved = doc_storage.save_document(loc.path, version_content)
    sc = saved.sidecar
    assert sc is not None

    # Update the index.
    docs_repo.upsert(
        conn,
        uuid=sc.id,
        project_uuid=project_uuid,
        path=loc.rel_path,
        title=sc.title,
        format=sc.format,
        content_hash=sc.content_hash,
        word_count=len(saved.content.split()),
        created_at=sc.created_at,
        updated_at=sc.updated_at,
    )

    return sc.content_hash or "", pre_restore.id