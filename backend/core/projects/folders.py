"""Project folders: create and list directories inside a project.

Folders are plain filesystem directories. The indexer discovers documents
inside them; empty folders are listed via list_folders().
"""

from __future__ import annotations

from pathlib import Path

from backend.storage.paths import sanitize_filename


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