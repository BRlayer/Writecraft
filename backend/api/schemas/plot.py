"""Schemas for the Plot Manager."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field

STATUSES = ("planned", "in_progress", "done")


class PlotCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=1)
    description: str = ""
    status: str = "planned"
    order_index: int = 0


class PlotUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str | None = None
    description: str | None = None
    status: str | None = None
    order_index: int | None = None


class PlotResponse(BaseModel):
    id: str
    project_uuid: str
    title: str
    description: str
    status: str
    order_index: int
    created_at: str
    updated_at: str