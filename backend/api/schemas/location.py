"""Schemas for the Location Manager."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field

KINDS = ("world", "region", "city", "building", "other")


class LocationCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1)
    kind: str = "other"
    description: str = ""
    parent_location_id: str | None = None
    notes: str | None = None


class LocationUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str | None = None
    kind: str | None = None
    description: str | None = None
    parent_location_id: str | None = None
    notes: str | None = None
    clear_parent: bool = False


class LocationResponse(BaseModel):
    id: str
    project_uuid: str
    name: str
    kind: str
    description: str
    parent_location_id: str | None
    notes: str | None
    created_at: str
    updated_at: str