"""Schemas for the Character Manager."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field

ROLES = ("protagonist", "antagonist", "supporting", "minor")


class CharacterCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1)
    role: str = "supporting"
    description: str = ""
    age: str | None = None
    appearance: str | None = None
    motivation: str | None = None
    background: str | None = None
    notes: str | None = None


class CharacterUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str | None = None
    role: str | None = None
    description: str | None = None
    age: str | None = None
    appearance: str | None = None
    motivation: str | None = None
    background: str | None = None
    notes: str | None = None


class CharacterResponse(BaseModel):
    id: str
    project_uuid: str
    name: str
    role: str
    description: str
    age: str | None
    appearance: str | None
    motivation: str | None
    background: str | None
    notes: str | None
    created_at: str
    updated_at: str