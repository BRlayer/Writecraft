"""Schemas for admin endpoints."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict


class ConfirmRequest(BaseModel):
    """Confirmation payload. The exact string must match, to avoid accidents."""

    model_config = ConfigDict(extra="forbid")

    confirm: str


class ResetResponse(BaseModel):
    status: str
    detail: str | None = None