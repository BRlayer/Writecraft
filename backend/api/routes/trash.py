"""Trash listing endpoint."""

from __future__ import annotations

from fastapi import APIRouter

from backend.api.schemas.trash import TrashEntryResponse
from backend.core.projects import trash as trash_mod

router = APIRouter(prefix="/trash", tags=["trash"])


@router.get("", response_model=list[TrashEntryResponse])
def list_trash() -> list[TrashEntryResponse]:
    """List trashed projects (filesystem is the source of truth)."""
    entries = trash_mod.list_trash()
    return [
        TrashEntryResponse(
            uuid=e.uuid,
            original_path=e.original_path,
            trashed_at=e.trashed_at,
            kind=e.kind,
        )
        for e in entries
    ]