"""Templates listing endpoint."""

from __future__ import annotations

from fastapi import APIRouter

from backend.api.schemas.templates import TemplateResponse
from backend.core.templates import manager as templates_mod

router = APIRouter(prefix="/templates", tags=["templates"])


@router.get("", response_model=list[TemplateResponse])
def list_templates() -> list[TemplateResponse]:
    """List all available templates (builtin + user)."""
    return [
        TemplateResponse(
            id=t.id,
            name=t.manifest.name,
            description=t.manifest.description,
            project_type=t.manifest.project_type,
            builtin=t.manifest.builtin,
        )
        for t in templates_mod.list_templates()
    ]