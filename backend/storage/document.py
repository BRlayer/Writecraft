"""High-level document operations.

A Document ties together a .md file, its sidecar and its content hash.
This module is storage-layer only: it does not know about projects, SQLite
or the API. Higher layers (project.py in 1.2, indexing in 1.3) build on it.
"""

from __future__ import annotations

import uuid
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path

from backend.storage import markdown, sidecar
from backend.storage.paths import sanitize_filename
from backend.storage.sidecar import DocumentSidecar


@dataclass
class Document:
    """A loaded document with its sidecar and freshness info."""

    path: Path
    content: str
    sidecar: DocumentSidecar | None
    sidecar_missing: bool
    externally_modified: bool


def _now_iso() -> str:
    return datetime.now(UTC).isoformat()


def create_document(
    directory: Path,
    title: str,
    content: str = "",
    *,
    tags: list[str] | None = None,
    properties: dict | None = None,
) -> Document:
    """Create a new .md + sidecar in `directory`.

    The filename is derived from `title` (sanitized). If a file with that name
    exists, a " (2)", " (3)"... suffix is appended.

    Raises ValueError if the title cannot be sanitized to a valid filename.
    """
    directory.mkdir(parents=True, exist_ok=True)
    stem = sanitize_filename(title)
    md_path = _unique_path(directory, stem)

    doc_uuid = str(uuid.uuid4())
    now = _now_iso()

    content_hash = markdown.write_markdown(md_path, content)

    sc = DocumentSidecar(
        id=doc_uuid,
        title=title,
        created_at=now,
        updated_at=now,
        tags=tags or [],
        properties=properties or {},
        content_hash=content_hash,
    )
    sidecar.write_sidecar(md_path, sc)

    return Document(
        path=md_path,
        content=markdown.normalize_newlines(content),
        sidecar=sc,
        sidecar_missing=False,
        externally_modified=False,
    )


def read_document(md_path: Path) -> Document:
    """Read a document from disk.

    - If the sidecar is missing, sidecar_missing=True and sidecar=None.
      We do NOT regenerate it silently (assigning a new UUID without consent
      violates PROJECT.md §16.5).
    - If the sidecar's content_hash differs from the file's current hash,
      externally_modified=True.
    """
    content = markdown.read_markdown(md_path)
    actual_hash = markdown.markdown_sha256(md_path)

    if not sidecar.sidecar_exists(md_path):
        return Document(
            path=md_path,
            content=content,
            sidecar=None,
            sidecar_missing=True,
            externally_modified=False,
        )

    try:
        sc = sidecar.read_sidecar(md_path)
    except Exception:
        # Corrupt sidecar: report as missing rather than crash.
        return Document(
            path=md_path,
            content=content,
            sidecar=None,
            sidecar_missing=True,
            externally_modified=False,
        )

    externally_modified = sc.content_hash is not None and sc.content_hash != actual_hash

    return Document(
        path=md_path,
        content=content,
        sidecar=sc,
        sidecar_missing=False,
        externally_modified=externally_modified,
    )


def save_document(
    md_path: Path,
    content: str,
    *,
    title: str | None = None,
    tags: list[str] | None = None,
    properties: dict | None = None,
) -> Document:
    """Save content to an existing document.

    Order: .md first (source of truth), then sidecar. If the sidecar write
    fails after the .md is written, the .md is saved but the sidecar's hash is
    stale; read_document() will report externally_modified=True.

    Raises if the document has no readable sidecar: use create_document() for
    new documents. (We refuse to invent a UUID for an existing file without
    explicit reconciliation.)
    """
    if not md_path.exists():
        raise FileNotFoundError(f"Document not found: {md_path}")
    if not sidecar.sidecar_exists(md_path):
        raise ValueError(
            f"Document has no sidecar: {md_path}. "
            f"Reconcile it explicitly (see indexing) instead of saving."
        )

    sc = sidecar.read_sidecar(md_path)
    now = _now_iso()

    content_hash = markdown.write_markdown(md_path, content)

    if title is not None:
        sc.title = title
    if tags is not None:
        sc.tags = tags
    if properties is not None:
        sc.properties = properties
    sc.updated_at = now
    sc.content_hash = content_hash

    sidecar.write_sidecar(md_path, sc)

    return Document(
        path=md_path,
        content=markdown.normalize_newlines(content),
        sidecar=sc,
        sidecar_missing=False,
        externally_modified=False,
    )


def rename_document(md_path: Path, new_title: str) -> Document:
    """Rename a document's .md and sidecar, preserving the UUID.

    Raises ValueError if the new title cannot be sanitized, or if the target
    name already exists.
    """
    if not md_path.exists():
        raise FileNotFoundError(f"Document not found: {md_path}")

    sc = sidecar.read_sidecar(md_path)
    new_stem = sanitize_filename(new_title)
    new_path = md_path.with_name(f"{new_stem}.md")

    if new_path == md_path:
        # No-op rename (same target). Just update the title in the sidecar.
        sc.title = new_title
        sc.updated_at = _now_iso()
        sidecar.write_sidecar(md_path, sc)
        return read_document(md_path)

    if new_path.exists():
        raise FileExistsError(f"Target already exists: {new_path}")

    old_sc_path = sidecar.sidecar_path_for(md_path)

    md_path.rename(new_path)
    old_sc_path.rename(sidecar.sidecar_path_for(new_path))

    sc.title = new_title
    sc.updated_at = _now_iso()
    sidecar.write_sidecar(new_path, sc)

    return read_document(new_path)


def _unique_path(directory: Path, stem: str) -> Path:
    """Return a non-colliding .md path in directory.

    Collisions are detected case-insensitively so Linux does not allow
    "Chapter.md" and "chapter.md" to coexist (Windows/macOS would collide).
    """
    candidate = directory / f"{stem}.md"
    if not _name_taken(directory, candidate.name):
        return candidate

    for n in range(2, 1000):
        candidate = directory / f"{stem} ({n}).md"
        if not _name_taken(directory, candidate.name):
            return candidate

    raise RuntimeError(f"Could not find a unique name for {stem!r} in {directory}")


def _name_taken(directory: Path, name: str) -> bool:
    """True if name (or a case-insensitive equivalent) exists in directory."""
    if not directory.exists():
        return False
    lower = name.lower()
    return any(p.name.lower() == lower for p in directory.iterdir())