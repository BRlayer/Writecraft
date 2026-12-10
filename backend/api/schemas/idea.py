"""Schemas for the Idea Vault."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field

CATEGORIES = (
    "idea", "phrase", "metaphor", "title", "character",
    "plot", "scene", "reflection", "fragment", "concept",
)
STATUSES = ("pending", "developed", "archived")


class IdeaCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = ""
    content: str = Field(min_length=1)
    category: str = "idea"
    tags: list[str] = Field(default_factory=list)
    project_uuid: str | None = None


class IdeaUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str | None = None
    content: str | None = None
    category: str | None = None
    tags: list[str] | None = None
    status: str | None = None
    project_uuid: str | None = None


class IdeaResponse(BaseModel):
    id: str
    title: str
    content: str
    category: str
    tags: list[str]
    status: str
    project_uuid: str | None
    document_uuid: str | None
    created_at: str
    updated_at: str


class IdeasSummary(BaseModel):
    pending: int = 0
    developed: int = 0
    archived: int = 0
    total: int = 0

class ConvertIdeaRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    project_uuid: str
    folder: str = "Documents"
    title: str | None = None  # if None, uses the idea's title


class ConvertIdeaResponse(BaseModel):
    idea_id: str
    document_uuid: str
    document_path: str
    project_uuid: str