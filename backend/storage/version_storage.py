"""Persistent version storage for documents.

Layout: <project>/.writecraft/versions/<doc_uuid>/<timestamp>.md

Versions are immutable snapshots, identified by their timestamp filename.
No sidecar: the content is self-contained.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path

from backend.storage.filesystem import ensure_dir, read_text, write_atomic


@dataclass
class VersionInfo:
    id: str            # timestamp string (filename without .md)
    path: Path         # absolute path to the version file
    created_at: str    # ISO timestamp extracted from filename
    size_bytes: int


def _versions_dir(project_dir: Path, doc_uuid: str) -> Path:
    return project_dir / ".writecraft" / "versions" / doc_uuid


def _timestamp_now() -> str:
    """ISO-8601 with '-' instead of ':' (Windows-safe filename)."""
    return datetime.now(UTC).strftime("%Y-%m-%dT%H-%M-%S")


def _unique_filename(directory: Path, base: str) -> Path:
    """Return <directory>/<base>.md, suffixed with -2, -3… if it exists."""
    candidate = directory / f"{base}.md"
    if not candidate.exists():
        return candidate
    n = 2
    while True:
        candidate = directory / f"{base}-{n}.md"
        if not candidate.exists():
            return candidate
        n += 1


def create_version(project_dir: Path, doc_uuid: str, content: str) -> VersionInfo:
    """Write a new version file. Returns metadata about it."""
    directory = ensure_dir(_versions_dir(project_dir, doc_uuid))
    filename_base = _timestamp_now()
    target = _unique_filename(directory, filename_base)
    write_atomic(target, content)

    version_id = target.stem
    stat = target.stat()
    return VersionInfo(
        id=version_id,
        path=target,
        created_at=version_id,
        size_bytes=stat.st_size,
    )


def list_versions(project_dir: Path, doc_uuid: str) -> list[VersionInfo]:
    """List versions newest first."""
    directory = _versions_dir(project_dir, doc_uuid)
    if not directory.is_dir():
        return []

    versions: list[VersionInfo] = []
    for path in directory.glob("*.md"):
        stat = path.stat()
        versions.append(
            VersionInfo(
                id=path.stem,
                path=path,
                created_at=path.stem,
                size_bytes=stat.st_size,
            )
        )
    # Newest first (filenames are sortable timestamps).
    versions.sort(key=lambda v: v.id, reverse=True)
    return versions


def read_version(project_dir: Path, doc_uuid: str, version_id: str) -> str:
    """Read a version's content. Raises FileNotFoundError if missing."""
    path = _versions_dir(project_dir, doc_uuid) / f"{version_id}.md"
    if not path.is_file():
        raise FileNotFoundError(f"Version {version_id} not found for doc {doc_uuid}")
    return read_text(path)


def delete_version(project_dir: Path, doc_uuid: str, version_id: str) -> None:
    path = _versions_dir(project_dir, doc_uuid) / f"{version_id}.md"
    if path.is_file():
        path.unlink()