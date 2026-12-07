"""Project creation, reading and discovery.

A project is a directory under the projects root, identified by a UUID, with a
project.json manifest and a standard folder structure (PROJECT.md §14).

This module is storage+core: it does not touch SQLite (that's 1.3) or the API
(that's 1.4). It discovers projects from the filesystem, never from the DB
(§14.1: "la lista de documentos no se mantiene en el manifiesto: se descubre
mediante el escaneo").
"""

from __future__ import annotations

import uuid
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from backend.storage import paths
from backend.storage.project_manifest import (
    KNOWN_PROJECT_TYPES,
    ProjectManifest,
    manifest_path,
    read_manifest,
    write_manifest,
)

# Standard subfolders created for every project (§14).
STANDARD_SUBFOLDERS: tuple[str, ...] = (
    "Documents",
    "Notes",
    "Characters",
    "Settings",
    "Timeline",
    "Resources",
)

WRITECRAFT_SUBFOLDERS: tuple[str, ...] = (
    "versions",
    "trash",
    "recovery",
)


@dataclass
class Project:
    """A project as loaded from disk.

    `manifest` is None if the directory has no project.json or it is invalid;
    `error` explains why in that case. Callers decide how to surface it
    (PROJECT.md §16.5: do not hide inconsistencies).
    """

    dir: Path
    manifest: ProjectManifest | None
    error: str | None = None

    @property
    def uuid(self) -> str:
        return self.dir.name

    @property
    def is_valid(self) -> bool:
        return self.manifest is not None


def _now_iso() -> str:
    return datetime.now(UTC).isoformat()


def create_project(
    *,
    name: str,
    type: str,
    template: str | None = None,
    description: str = "",
    objective: str = "",
    settings: dict[str, Any] | None = None,
) -> Project:
    """Create a new project directory with manifest and standard folders.

    If `template` is given, it must be the id of an existing template whose
    project_type matches `type`. The template's structure/ tree is copied
    into the project after the standard folders are created.
    """
    if not name or not name.strip():
        raise ValueError("Project name must be non-empty")
    if type not in KNOWN_PROJECT_TYPES:
        raise ValueError(
            f"Unknown project type {type!r}. Known: {sorted(KNOWN_PROJECT_TYPES)}"
        )

    # Resolve the template first so we fail before touching the filesystem.
    template_obj = None
    if template is not None:
        from backend.core.templates import manager as templates_mod

        template_obj = templates_mod.find_template(template)
        if template_obj is None:
            raise ValueError(f"Template not found: {template}")
        if template_obj.manifest.project_type != type:
            raise ValueError(
                f"Template {template} has project_type "
                f"{template_obj.manifest.project_type!r}, but project type is {type!r}"
            )

    root = paths.ensure_projects_root()
    project_uuid = str(uuid.uuid4())
    project_dir = root / project_uuid

    if project_dir.exists():
        raise RuntimeError(f"Project directory already exists: {project_dir}")

    project_dir.mkdir(parents=False, exist_ok=False)

    for sub in STANDARD_SUBFOLDERS:
        (project_dir / sub).mkdir()
    writecraft_dir = project_dir / ".writecraft"
    writecraft_dir.mkdir()
    for sub in WRITECRAFT_SUBFOLDERS:
        (writecraft_dir / sub).mkdir()

    if template_obj is not None:
        templates_mod.apply_template(project_dir, template_obj)

    now = _now_iso()
    manifest = ProjectManifest(
        id=project_uuid,
        name=name.strip(),
        type=type,
        template=template,
        description=description,
        objective=objective,
        status="active",
        created_at=now,
        updated_at=now,
        settings=settings or {},
    )
    write_manifest(project_dir, manifest)

    return Project(dir=project_dir, manifest=manifest)


def read_project(project_dir: Path) -> Project:
    """Read a project from its directory.

    If the manifest is missing or invalid, returns a Project with manifest=None
    and error set. Does not raise for those cases (callers decide).
    Raises FileNotFoundError only if the directory itself does not exist.
    """
    if not project_dir.is_dir():
        raise FileNotFoundError(f"Project directory not found: {project_dir}")

    try:
        manifest = read_manifest(project_dir)
    except FileNotFoundError:
        return Project(
            dir=project_dir,
            manifest=None,
            error=f"Missing {manifest_path(project_dir).name}",
        )
    except Exception as exc:
        return Project(
            dir=project_dir,
            manifest=None,
            error=f"Invalid manifest: {exc}",
        )

    return Project(dir=project_dir, manifest=manifest)


def save_manifest(project: Project, manifest: ProjectManifest) -> Project:
    """Persist an updated manifest, refreshing updated_at.

    The caller is responsible for only modifying fields that make sense;
    this function does not enforce semantic rules (renaming, archiving, etc.
    live in higher layers or the API).
    """
    manifest.updated_at = _now_iso()
    write_manifest(project.dir, manifest)
    return Project(dir=project.dir, manifest=manifest)


# Reserved dir names under the projects root that are not projects.
_RESERVED_NAMES = {".trash", "detached"}


def list_projects() -> list[Project]:
    """Discover all projects under the projects root.

    Reserved entries (.trash/, detached/) are skipped: they hold moved
    projects, not live ones.
    """
    root = paths.ensure_projects_root()
    result: list[Project] = []
    for entry in sorted(root.iterdir()):
        if not entry.is_dir():
            continue
        if entry.name in _RESERVED_NAMES:
            continue
        result.append(read_project(entry))
    return result