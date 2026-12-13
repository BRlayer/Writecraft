"""Schemas for the Chapter Planner."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field


class ChapterCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=1)
    summary: str = ""
    order_index: int = 0
    document_uuid: str | None = None


class ChapterUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str | None = None
    summary: str | None = None
    order_index: int | None = None
    document_uuid: str | None = None
    clear_document: bool = False


class ChapterResponse(BaseModel):
    id: str
    project_uuid: str
    title: str
    summary: str
    order_index: int
    document_uuid: str | None
    created_at: str
    updated_at: str