"""Gamification endpoints.

4.3: state read/write, IP balance, achievements (empty for now).
"""

from __future__ import annotations

import sqlite3

from fastapi import APIRouter, Depends, HTTPException

from backend.api.dependencies import get_db
from backend.api.schemas.gamification import (
    AchievementsResponse,
    AchievementUnlocked,
    GamificationStateResponse,
    GoalInfo,
    GoalPatchRequest,
    IpSummary,
    StatePatchRequest,
)
from backend.core.gamification import service as gam_service
from backend.database.repositories import gamification as gam_repo

router = APIRouter(prefix="/gamification", tags=["gamification"])


def _to_state_response(data: dict) -> GamificationStateResponse:
    return GamificationStateResponse(
        state=data["state"],
        goals={k: GoalInfo(**v) for k, v in data["goals"].items()},
        ip=IpSummary(**data["ip"]),
    )


@router.get("/state", response_model=GamificationStateResponse)
def get_state(conn: sqlite3.Connection = Depends(get_db)) -> GamificationStateResponse:
    return _to_state_response(gam_service.get_full_state(conn))


@router.patch("/state", response_model=GamificationStateResponse)
def patch_state(
    body: StatePatchRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> GamificationStateResponse:
    updates = {k: str(v) for k, v in body.model_dump(exclude_unset=True).items()}
    return _to_state_response(gam_service.patch_state(conn, updates))


@router.patch("/goals/{goal_id}", response_model=GamificationStateResponse)
def patch_goal(
    goal_id: str,
    body: GoalPatchRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> GamificationStateResponse:
    try:
        gam_service.patch_goal(conn, goal_id, target=body.target, enabled=body.enabled)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return _to_state_response(gam_service.get_full_state(conn))


@router.get("/ip", response_model=IpSummary)
def get_ip(conn: sqlite3.Connection = Depends(get_db)) -> IpSummary:
    return IpSummary(**gam_repo.ip_summary(conn))


@router.get("/achievements", response_model=AchievementsResponse)
def get_achievements(
    conn: sqlite3.Connection = Depends(get_db),
) -> AchievementsResponse:
    rows = gam_repo.list_unlocked(conn)
    return AchievementsResponse(
        unlocked=[
            AchievementUnlocked(
                id=r["id"],
                unlocked_at=r["unlocked_at"],
                ip_awarded=r["ip_awarded"],
            )
            for r in rows
        ],
        total=0,  # populated in 4.5 when the catalog exists
    )