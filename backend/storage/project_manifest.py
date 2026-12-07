"""Project manifest (project.json) model and I/O.

The manifest is the source of truth for a project's identity and configuration
(PROJECT.md §14.1). It lives at <project_dir>/project.json. It is written
atomically; reads validate strictly so corruption surfaces early.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator

from backend.storage.filesystem import read_text, write_atomic

MANIFEST_FILENAME = "project.json"

KNOWN_PROJECT_TYPES = {
    "narrative",
    "poetry",
    "essay",
    "academic",
    "personal",
    "custom",
}

KNOWN_PROJECT_STATUSES = {"active", "archived", "trashed", "completed"}

class ProjectManifest(BaseModel):
    """Contents of project.json."""

    model_config = ConfigDict(extra="forbid")

    schema_version: int = 1
    id: str = Field(min_length=1)
    name: str = Field(min_length=1)
    type: str
    template: str | None = None
    description: str = ""
    objective: str = ""
    status: str = "active"
    created_at: str
    updated_at: str
    settings: dict[str, Any] = Field(default_factory=dict)
    deadline: str | None = None

    @field_validator("type")
    @classmethod
    def _validate_type(cls, v: str) -> str:
        if v not in KNOWN_PROJECT_TYPES:
            raise ValueError(
                f"Unknown project type {v!r}. "
                f"Known types: {sorted(KNOWN_PROJECT_TYPES)}"
            )
        return v

    @field_validator("status")
    @classmethod
    def _validate_status(cls, v: str) -> str:
        if v not in KNOWN_PROJECT_STATUSES:
            raise ValueError(
                f"Unknown project status {v!r}. "
                f"Known statuses: {sorted(KNOWN_PROJECT_STATUSES)}"
            )
        return v


def manifest_path(project_dir: Path) -> Path:
    """Return the project.json path inside a project directory."""
    return project_dir / MANIFEST_FILENAME


def read_manifest(project_dir: Path) -> ProjectManifest:
    """Read and validate project.json. Raises if missing or invalid."""
    path = manifest_path(project_dir)
    raw = json.loads(read_text(path))
    return ProjectManifest.model_validate(raw)


def write_manifest(project_dir: Path, manifest: ProjectManifest) -> None:
    """Atomically write project.json for a project."""
    path = manifest_path(project_dir)
    payload = manifest.model_dump(mode="json")
    text = json.dumps(payload, indent=2, ensure_ascii=False) + "\n"
    write_atomic(path, text)