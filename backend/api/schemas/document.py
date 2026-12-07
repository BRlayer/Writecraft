"""Pydantic schemas for the document endpoints."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field


class DocumentResponse(BaseModel):
    uuid: str
    project_uuid: str
    path: str
    title: str
    format: str
    content: str
    content_hash: str
    word_count: int
    created_at: str
    updated_at: str


class DocumentCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=1)
    content: str = ""
    folder: str = "Documents"


class DocumentSaveRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    content: str
    expected_hash: str | None = None


class DocumentRenameRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=1)


class DocumentDeleteRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    confirm: bool


class DocumentOperationResponse(BaseModel):
    uuid: str
    status: str
    detail: str | None = None