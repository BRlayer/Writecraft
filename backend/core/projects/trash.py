"""Trash, restore, detach and permanent delete for projects.

Disk layout:
  <projects_root>/.trash/<uuid>/        (trashed, recoverable)
  <projects_root>/detached/<uuid>/      (detached, out of index, still on disk)

Each trashed project has a .trash_meta.json with original metadata. Detached
projects have a .detach_meta.json. This module is pure filesystem logic; the
caller is responsible for keeping SQLite in sync.
"""

from __future__ import annotations

import json
import shutil
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path

from backend.storage import paths
from backend.storage.filesystem import read_text, write_atomic

TRASH_DIRNAME = ".trash"
DETACHED_DIRNAME = "detached"
TRASH_META_FILENAME = ".trash_meta.json"
DETACH_META_FILENAME = ".detach_meta.json"


@dataclass
class TrashEntry:
    uuid: str
    original_path: str
    trashed_at: str
    kind: str = "project"


def _now_iso() -> str:
    return datetime.now(UTC).isoformat()


def trash_root() -> Path:
    return paths.get_projects_root() / TRASH_DIRNAME


def detached_root() -> Path:
    return paths.get_projects_root() / DETACHED_DIRNAME


def move_to_trash(project_uuid: str) -> TrashEntry:
    """Move <projects_root>/<uuid> to <projects_root>/.trash/<uuid>.

    Raises FileNotFoundError if the project is not at its expected location.
    Raises FileExistsError if .trash/<uuid> already exists (no overwrite).
    """
    source = paths.get_projects_root() / project_uuid
    if not source.is_dir():
        raise FileNotFoundError(f"Project {project_uuid} not found at {source}")

    dest = trash_root() / project_uuid
    if dest.exists():
        raise FileExistsError(f"Trash already contains {project_uuid}")

    dest.parent.mkdir(parents=True, exist_ok=True)
    source.rename(dest)

    entry = TrashEntry(
        uuid=project_uuid,
        original_path=project_uuid,
        trashed_at=_now_iso(),
        kind="project",
    )
    write_atomic(
        dest / TRASH_META_FILENAME,
        json.dumps(
            {
                "uuid": entry.uuid,
                "original_path": entry.original_path,
                "trashed_at": entry.trashed_at,
                "kind": entry.kind,
            },
            indent=2,
        )
        + "\n",
    )
    return entry


def list_trash() -> list[TrashEntry]:
    """List trashed projects with their metadata. Empty if trash dir missing."""
    root = trash_root()
    if not root.is_dir():
        return []

    entries: list[TrashEntry] = []
    for entry_dir in sorted(root.iterdir()):
        if not entry_dir.is_dir():
            continue
        meta_path = entry_dir / TRASH_META_FILENAME
        if not meta_path.is_file():
            continue
        try:
            raw = json.loads(read_text(meta_path))
        except Exception:
            continue
        try:
            entries.append(
                TrashEntry(
                    uuid=raw["uuid"],
                    original_path=raw["original_path"],
                    trashed_at=raw["trashed_at"],
                    kind=raw.get("kind", "project"),
                )
            )
        except (KeyError, TypeError):
            continue
    return entries


def restore_from_trash(project_uuid: str) -> Path:
    """Move .trash/<uuid> back to <projects_root>/<uuid>.

    Raises FileNotFoundError if not trashed.
    Raises FileExistsError if <projects_root>/<uuid> already exists.
    """
    source = trash_root() / project_uuid
    if not source.is_dir():
        raise FileNotFoundError(f"Project {project_uuid} not in trash")

    dest = paths.get_projects_root() / project_uuid
    if dest.exists():
        raise FileExistsError(
            f"Cannot restore {project_uuid}: a directory with that uuid already exists"
        )

    meta_path = source / TRASH_META_FILENAME
    # Remove trash metadata before moving back (it's trash-only).
    if meta_path.is_file():
        meta_path.unlink()

    source.rename(dest)
    return dest


def detach(project_uuid: str) -> Path:
    """Move <projects_root>/<uuid> to <projects_root>/detached/<uuid>.

    The project stays on disk but is excluded from list_projects().
    Raises FileNotFoundError / FileExistsError like move_to_trash.
    """
    source = paths.get_projects_root() / project_uuid
    if not source.is_dir():
        raise FileNotFoundError(f"Project {project_uuid} not found at {source}")

    dest = detached_root() / project_uuid
    if dest.exists():
        raise FileExistsError(f"Detached directory already contains {project_uuid}")

    dest.parent.mkdir(parents=True, exist_ok=True)
    source.rename(dest)

    write_atomic(
        dest / DETACH_META_FILENAME,
        json.dumps(
            {"uuid": project_uuid, "detached_at": _now_iso()},
            indent=2,
        )
        + "\n",
    )
    return dest


def permanent_delete(project_uuid: str) -> None:
    """Delete .trash/<uuid> from disk. Irreversible.

    Refuses if the project isn't in the trash (must be trashed first).
    """
    source = trash_root() / project_uuid
    if not source.is_dir():
        raise FileNotFoundError(
            f"Project {project_uuid} is not in trash; delete requires a trashed project"
        )
    shutil.rmtree(source)