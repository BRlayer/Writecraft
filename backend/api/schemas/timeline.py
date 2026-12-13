"""Schemas for the Timeline."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field


class TimelineEventCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=1)
    description: str = ""
    when_text: str | None = None
    order_index: int = 0


class TimelineEventUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str | None = None
    description: str | None = None
    when_text: str | None = None
    order_index: int | None = None


class TimelineEventResponse(BaseModel):
    id: str
    project_uuid: str
    title: str
    description: str
    when_text: str | None
    order_index: int
    created_at: str
    updated_at: str