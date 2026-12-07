"""Project template discovery and application.

Templates live as directories under <repo>/templates/ (builtin) and
<data_root>/templates/ (user, currently unused but supported). Each template
has a template.json and a structure/ tree that is copied into a new project.

Applying a template:
- Copies structure/* into the project directory (never into .writecraft/).
- For each .md, creates a fresh sidecar with a new UUID (never copies the
  template's sidecars, if any — that would share UUIDs across projects).
"""

from __future__ import annotations

import json
import shutil
from dataclasses import dataclass
from pathlib import Path

from pydantic import BaseModel, ConfigDict, Field, field_validator

from backend.storage import document, paths
from backend.storage.filesystem import read_text
from backend.storage.project_manifest import KNOWN_PROJECT_TYPES

TEMPLATE_MANIFEST = "template.json"
TEMPLATE_STRUCTURE = "structure"


class TemplateManifest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    schema_version: int = 1
    name: str = Field(min_length=1)
    description: str = ""
    project_type: str
    builtin: bool = False

    @field_validator("project_type")
    @classmethod
    def _validate_type(cls, v: str) -> str:
        if v not in KNOWN_PROJECT_TYPES:
            raise ValueError(
                f"Unknown project type {v!r}. Known: {sorted(KNOWN_PROJECT_TYPES)}"
            )
        return v


@dataclass
class Template:
    """A discovered template."""

    id: str            # full path, e.g. "narrative/novel"
    dir: Path          # absolute path to the template dir
    manifest: TemplateManifest

    @property
    def structure_dir(self) -> Path:
        return self.dir / TEMPLATE_STRUCTURE


def _builtin_root() -> Path:
    # <repo>/backend/core/templates/manager.py -> parents[3] is <repo>
    return Path(__file__).resolve().parents[3] / "templates"


def _user_root() -> Path:
    return paths.get_data_root() / "templates"


def _load_template(template_dir: Path, template_id: str) -> Template | None:
    manifest_path = template_dir / TEMPLATE_MANIFEST
    if not manifest_path.is_file():
        return None
    try:
        raw = json.loads(read_text(manifest_path))
        manifest = TemplateManifest.model_validate(raw)
    except Exception:
        return None
    return Template(id=template_id, dir=template_dir, manifest=manifest)


def _scan_root(root: Path) -> list[Template]:
    """Recursively discover templates under root. Template ids are relative paths."""
    if not root.is_dir():
        return []
    found: list[Template] = []
    for candidate in sorted(root.rglob(TEMPLATE_MANIFEST)):
        template_dir = candidate.parent
        rel = template_dir.relative_to(root)
        template_id = str(rel).replace("\\", "/")
        tpl = _load_template(template_dir, template_id)
        if tpl is not None:
            found.append(tpl)
    return found


def list_templates() -> list[Template]:
    """Discover builtin + user templates, builtin first."""
    builtin = _scan_root(_builtin_root())
    user = _scan_root(_user_root())
    return builtin + user


def find_template(template_id: str) -> Template | None:
    for tpl in list_templates():
        if tpl.id == template_id:
            return tpl
    return None


def apply_template(project_dir: Path, template: Template) -> None:
    """Copy the template's structure into an existing project directory.

    Never overwrites existing files. Skips .writecraft/. Creates sidecars
    with fresh UUIDs for each .md copied.
    """
    if template.manifest.project_type == "custom":
        # Custom templates may be empty; still copy structure if present.
        pass

    structure = template.structure_dir
    if not structure.is_dir():
        return

    for src in sorted(structure.rglob("*")):
        if not src.is_file():
            continue
        if src.name == ".gitkeep":
            continue
        rel = src.relative_to(structure)
        # Refuse to write into .writecraft/ even if a template includes it.
        if rel.parts and rel.parts[0] == ".writecraft":
            continue

        dest = project_dir / rel
        if dest.exists():
            continue  # never overwrite

        dest.parent.mkdir(parents=True, exist_ok=True)

        if src.suffix == ".md":
            content = read_text(src)
            document.create_document(
                dest.parent,
                dest.stem,
                content,
            )
        else:
            shutil.copy2(src, dest)