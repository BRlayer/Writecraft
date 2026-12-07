"""Pydantic schemas for versions and recovery."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict


class VersionSummary(BaseModel):
    id: str
    created_at: str
    size_bytes: int


class VersionContent(BaseModel):
    id: str
    created_at: str
    content: str


class CreateVersionRequest(BaseModel):
    """Optional: save the current content, or pass content explicitly."""

    model_config = ConfigDict(extra="forbid")

    content: str | None = None
    label: str | None = None


class WriteRecoveryRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    content: str


class RecoveryContent(BaseModel):
    doc_uuid: str
    content: str
    modified_at: str
    size_bytes: int


class RecoveryOrphan(BaseModel):
    doc_uuid: str
    modified_at: str
    size_bytes: int
    doc_path: str | None = None


class RestoreResponse(BaseModel):
    doc_uuid: str
    restored_from: str
    content_hash: str
    new_version_id: str