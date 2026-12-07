"""Ephemeral recovery files for in-flight edits.

Layout: <project>/.writecraft/recovery/<doc_uuid>.md

Recovery files are written by the frontend while the user has unsaved changes.
They are deleted on successful save. On app start, the frontend may offer to
restore any recovery file newer than the corresponding .md (ADR-001).
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path

from backend.storage.filesystem import ensure_dir, read_text, write_atomic


@dataclass
class RecoveryInfo:
    path: Path
    modified_at: str
    size_bytes: int


def _recovery_dir(project_dir: Path) -> Path:
    return project_dir / ".writecraft" / "recovery"


def _recovery_path(project_dir: Path, doc_uuid: str) -> Path:
    return _recovery_dir(project_dir) / f"{doc_uuid}.md"


def write_recovery(project_dir: Path, doc_uuid: str, content: str) -> RecoveryInfo:
    ensure_dir(_recovery_dir(project_dir))
    path = _recovery_path(project_dir, doc_uuid)
    write_atomic(path, content)
    stat = path.stat()
    mtime = datetime.fromtimestamp(stat.st_mtime, tz=UTC).isoformat()
    return RecoveryInfo(path=path, modified_at=mtime, size_bytes=stat.st_size)


def read_recovery(project_dir: Path, doc_uuid: str) -> str:
    path = _recovery_path(project_dir, doc_uuid)
    if not path.is_file():
        raise FileNotFoundError(f"No recovery for doc {doc_uuid}")
    return read_text(path)


def recovery_exists(project_dir: Path, doc_uuid: str) -> bool:
    return _recovery_path(project_dir, doc_uuid).is_file()


def delete_recovery(project_dir: Path, doc_uuid: str) -> None:
    path = _recovery_path(project_dir, doc_uuid)
    if path.is_file():
        path.unlink()


def list_recovery(project_dir: Path) -> list[tuple[str, RecoveryInfo]]:
    """Return (doc_uuid, info) for every recovery file in the project."""
    directory = _recovery_dir(project_dir)
    if not directory.is_dir():
        return []
    results: list[tuple[str, RecoveryInfo]] = []
    for path in directory.glob("*.md"):
        stat = path.stat()
        results.append(
            (
                path.stem,
                RecoveryInfo(
                    path=path,
                    modified_at=datetime.fromtimestamp(
                        stat.st_mtime, tz=UTC
                    ).isoformat(),
                    size_bytes=stat.st_size,
                ),
            )
        )
    return results