"""Admin endpoints: destructive resets with explicit confirmation."""

from __future__ import annotations

import sqlite3

from fastapi import APIRouter, Depends, HTTPException

from backend.api.dependencies import get_db
from backend.api.schemas.admin import ConfirmRequest, ResetResponse
from backend.core.admin import reset as reset_mod

router = APIRouter(prefix="/admin", tags=["admin"])

# Confirmation strings (must match exactly).
CONFIRM_GAMIFICATION = "RESET GAMIFICATION"
CONFIRM_FACTORY = "DELETE EVERYTHING"


@router.post("/reset-gamification", response_model=ResetResponse)
def reset_gamification(
    body: ConfirmRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> ResetResponse:
    """Wipe gamification progress. Keeps projects, documents and sessions."""
    if body.confirm != CONFIRM_GAMIFICATION:
        raise HTTPException(
            status_code=400,
            detail=f"Confirmation required: send {{\"confirm\": \"{CONFIRM_GAMIFICATION}\"}}",
        )
    reset_mod.reset_gamification(conn)
    return ResetResponse(status="ok", detail="Gamification reset")


@router.post("/factory-reset", response_model=ResetResponse)
def factory_reset(body: ConfirmRequest) -> ResetResponse:
    """Delete ALL user data (projects, DB, backups). Irreversible.

    Note: this endpoint doesn't use the DB dependency because the DB is deleted
    during the operation. It opens its own connections as needed.
    """
    if body.confirm != CONFIRM_FACTORY:
        raise HTTPException(
            status_code=400,
            detail=f"Confirmation required: send {{\"confirm\": \"{CONFIRM_FACTORY}\"}}",
        )
    reset_mod.factory_reset()
    return ResetResponse(status="ok", detail="All data deleted")