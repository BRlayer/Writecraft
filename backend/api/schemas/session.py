"""Schemas for the sessions endpoints."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict


class SessionStartRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    project_uuid: str
    document_uuid: str


class SessionResponse(BaseModel):
    id: int
    project_uuid: str | None
    document_uuid: str | None
    started_at: str
    ended_at: str | None
    active_seconds: int
    words_before: int
    words_after: int
    net_words: int