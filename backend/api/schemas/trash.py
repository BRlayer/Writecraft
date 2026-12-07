"""Pydantic schemas for trash, restore, detach and permanent delete."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict


class TrashEntryResponse(BaseModel):
    uuid: str
    original_path: str
    trashed_at: str
    kind: str


class PermanentDeleteRequest(BaseModel):
    """Body for permanent delete. Confirmation is required by design (§4.4)."""

    model_config = ConfigDict(extra="forbid")

    confirm: bool


class OperationResponse(BaseModel):
    """Generic response for destructive/lifecycle operations."""

    uuid: str
    status: str
    detail: str | None = None