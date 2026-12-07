"""Pydantic schemas for project API requests and responses."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class ProjectCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1)
    type: str
    template: str | None = None
    description: str = ""
    objective: str = ""
    settings: dict[str, Any] = Field(default_factory=dict)


class ProjectUpdateRequest(BaseModel):
    """Fields the user can change on an existing project.

    Only these are mutable via PATCH. Status transitions go through dedicated
    endpoints (archive/unarchive/trash/restore).
    """

    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, min_length=1)
    description: str | None = None
    objective: str | None = None
    template: str | None = None
    settings: dict[str, Any] | None = None


class DocumentSummary(BaseModel):
    """Lightweight view of an indexed document."""

    uuid: str
    path: str
    title: str
    format: str
    word_count: int
    updated_at: str


class ProjectResponse(BaseModel):
    """Project as returned by the API.

    `valid=False` + `error` is how we surface projects whose manifest is
    missing or corrupt (PROJECT.md §16.5: don't hide inconsistencies).
    """

    uuid: str
    name: str | None = None
    type: str | None = None
    template: str | None = None
    description: str | None = None
    objective: str | None = None
    status: str | None = None
    word_goal: int | None = None
    created_at: str | None = None
    updated_at: str | None = None
    valid: bool
    error: str | None = None
    path: str | None = None
    documents: list[DocumentSummary] | None = None


class ReindexResponse(BaseModel):
    projects_indexed: int = 0
    projects_skipped: int = 0
    projects_removed: int = 0
    documents_indexed: int = 0
    documents_skipped: int = 0
    documents_removed: int = 0
    issues: list[dict[str, Any]] = Field(default_factory=list)