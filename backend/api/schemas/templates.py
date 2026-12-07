"""Schemas for the templates endpoints."""

from __future__ import annotations

from pydantic import BaseModel


class TemplateResponse(BaseModel):
    id: str
    name: str
    description: str
    project_type: str
    builtin: bool