"""Schemas for the Rules Manager."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field

CATEGORIES = ("magic", "curse", "law", "prophecy", "taboo", "custom", "other")
SCOPES = ("world", "character", "location", "group")


class RuleCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=1)
    description: str = ""
    category: str = "other"
    scope: str = "world"
    scope_uuid: str | None = None
    consequence: str = ""
    status_note: str = ""
    exception_of: str | None = None
    active: bool = True
    tags: list[str] = Field(default_factory=list)
    character_ids: list[str] = Field(default_factory=list)


class RuleUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str | None = None
    description: str | None = None
    category: str | None = None
    scope: str | None = None
    scope_uuid: str | None = None
    consequence: str | None = None
    status_note: str | None = None
    exception_of: str | None = None
    active: bool | None = None
    tags: list[str] | None = None
    character_ids: list[str] | None = None
    clear_scope_uuid: bool = False
    clear_exception_of: bool = False


class RuleResponse(BaseModel):
    id: str
    project_uuid: str
    title: str
    description: str
    category: str
    scope: str
    scope_uuid: str | None
    consequence: str
    status_note: str
    exception_of: str | None
    active: int
    tags: list[str]
    character_ids: list[str]
    created_at: str
    updated_at: str