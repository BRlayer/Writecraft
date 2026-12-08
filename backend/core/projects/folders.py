"""Project folders: create and list directories inside a project.

Folders are plain filesystem directories. The indexer discovers documents
inside them; empty folders are listed via list_folders().
"""

from __future__ import annotations

from pathlib import Path

from backend.storage.paths import sanitize_filename

import shutil
from datetime import UTC, datetime


def create_folder(project_dir: Path, name: str, parent: str | None = None) -> str:
    """Create a folder inside the project. Returns its relative path.

    Raises ValueError if the name is invalid or the folder already exists.
    """
    safe_name = sanitize_filename(name)
    base = project_dir
    if parent:
        # Normalize parent and reject traversal.
        base = (project_dir / parent).resolve()
        if not str(base).startswith(str(project_dir.resolve())):
            raise ValueError("Parent folder is outside the project")

    target = base / safe_name
    if target.exists():
        raise ValueError(f"Folder already exists: {safe_name}")

    target.mkdir(parents=True, exist_ok=False)
    return str(target.relative_to(project_dir)).replace("\\", "/")


def list_folders(project_dir: Path) -> list[str]:
    """List all directories under the project (recursive), excluding .writecraft.

    Returns relative paths, sorted.
    """
    result: list[str] = []
    for child in project_dir.rglob("*"):
        if not child.is_dir():
            continue
        rel = child.relative_to(project_dir)
        parts = rel.parts
        if parts and parts[0] == ".writecraft":
            continue
        result.append(str(rel).replace("\\", "/"))
    return sorted(result)


def delete_folder(project_dir: Path, folder_path: str) -> str:
    """Move a folder (and its contents) to .writecraft/trash/<timestamp>-<name>/.

    Returns the trash path (relative to project dir).

    Raises ValueError if the folder doesn't exist, is outside the project,
    or is .writecraft/.
    """
    if not folder_path or not folder_path.strip():
        raise ValueError("Folder path is required")

    normalized = folder_path.replace("\\", "/").strip("/")
    parts = normalized.split("/")
    if any(p in ("..", "") for p in parts):
        raise ValueError(f"Invalid folder path: {folder_path!r}")

    # Refuse .writecraft/ (it's reserved for internal use).
    if parts[0] == ".writecraft":
        raise ValueError(".writecraft/ is reserved")

    target = project_dir / normalized
    if not target.is_dir():
        raise ValueError(f"Folder not found: {normalized}")

    # Ensure the target is inside the project (no symlink escape).
    if not str(target.resolve()).startswith(str(project_dir.resolve())):
        raise ValueError("Folder is outside the project")

    # Move to trash.
    trash_root = project_dir / ".writecraft" / "trash"
    trash_root.mkdir(parents=True, exist_ok=True)
    timestamp = datetime.now(UTC).strftime("%Y%m%dT%H%M%S")
    safe_name = parts[-1]
    dest = trash_root / f"{timestamp}-{safe_name}"
    if dest.exists():
        n = 2
        while dest.exists():
            dest = trash_root / f"{timestamp}-{safe_name}-{n}"
            n += 1

    shutil.move(str(target), str(dest))

    # If the parent is now empty and it's a nested folder, remove it too.
    parent = target.parent
    if parent != project_dir and parent.is_dir() and not any(parent.iterdir()):
        try:
            parent.rmdir()
        except OSError:
            pass

    return str(dest.relative_to(project_dir)).replace("\\", "/")