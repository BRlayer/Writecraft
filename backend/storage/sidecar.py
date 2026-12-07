"""Document sidecars.

Each .md file has a sibling sidecar named "<file>.writecraft.json" holding
metadata (identity, timestamps, hash). The sidecar is NOT the source of truth
for content; the .md is. The sidecar is the source of truth for the document's
stable UUID.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from pydantic import BaseModel, ConfigDict, Field

from backend.storage.filesystem import read_text, write_atomic

SIDECAR_SUFFIX = ".writecraft.json"


class DocumentSidecar(BaseModel):
    """Metadata stored next to a Markdown document."""

    model_config = ConfigDict(extra="forbid")

    schema_version: int = 1
    id: str = Field(min_length=1)
    type: str = "document"
    title: str
    created_at: str
    updated_at: str
    format: str = "markdown"
    tags: list[str] = Field(default_factory=list)
    properties: dict[str, Any] = Field(default_factory=dict)
    content_hash: str | None = None


def sidecar_path_for(md_path: Path) -> Path:
    """Return the sidecar path for a given .md path."""
    return md_path.with_name(md_path.name + SIDECAR_SUFFIX)


def read_sidecar(md_path: Path) -> DocumentSidecar:
    """Read and validate the sidecar for a .md. Raises if missing or invalid."""
    sc_path = sidecar_path_for(md_path)
    raw = json.loads(read_text(sc_path))
    return DocumentSidecar.model_validate(raw)


def write_sidecar(md_path: Path, sidecar: DocumentSidecar) -> None:
    """Atomically write the sidecar for a .md."""
    sc_path = sidecar_path_for(md_path)
    payload = sidecar.model_dump(mode="json")
    text = json.dumps(payload, indent=2, ensure_ascii=False) + "\n"
    write_atomic(sc_path, text)


def sidecar_exists(md_path: Path) -> bool:
    return sidecar_path_for(md_path).exists()