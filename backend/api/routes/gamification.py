"""Gamification endpoints.

4.3: state read/write, IP balance, achievements (empty for now).
"""

from __future__ import annotations

import sqlite3

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict

from backend.api.dependencies import get_db
from backend.api.schemas.gamification import (
    AchievementsResponse,
    AchievementUnlocked,
    AchievementWithProgress,
    ActiveChallenge,
    ChallengesActiveResponse,
    ChallengesCompletedResponse,
    CompletedChallenge,
    GamificationStateResponse,
    GoalInfo,
    GoalPatchRequest,
    IpSummary,
    StatePatchRequest,
)
from backend.core.gamification import achievements as ach_mod
from backend.core.gamification import challenges as ch_mod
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

"""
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
"""

class StreakRecoveryRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    lost_streak: int


class StreakRecoveryResponse(BaseModel):
    cost: int
    recovered_streak: int
    new_balance: int


@router.post("/streak/recover", response_model=StreakRecoveryResponse)
def recover_streak(
    body: StreakRecoveryRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> StreakRecoveryResponse:
    try:
        cost, recovered = gam_service.spend_streak_recovery(conn, body.lost_streak)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    # Mark the lost day as active (so the streak is restored).
    # The day to restore: the most recent missing day before the current streak.
    # Simplified: we insert an activity_daily row for "yesterday" with net_words=0,
    # sessions_count=1, so it counts as an active day.
    from datetime import date, timedelta
    yesterday = (date.today() - timedelta(days=1)).isoformat()
    conn.execute(
        """
        INSERT INTO activity_daily (date, words_written, words_deleted, net_words,
                                     active_seconds, sessions_count)
        VALUES (?, 0, 0, 0, 0, 1)
        ON CONFLICT(date) DO UPDATE SET sessions_count = sessions_count + 1
        """,
        (yesterday,),
    )

    return StreakRecoveryResponse(
        cost=cost,
        recovered_streak=recovered,
        new_balance=gam_repo.ip_balance(conn),
    )

@router.get("/achievements", response_model=AchievementsResponse)
def get_achievements(
    conn: sqlite3.Connection = Depends(get_db),
) -> AchievementsResponse:
    unlocked_rows = gam_repo.list_unlocked(conn)
    catalog = ach_mod.get_catalog_with_progress(conn)
    return AchievementsResponse(
        unlocked=[
            AchievementUnlocked(
                id=r["id"],
                unlocked_at=r["unlocked_at"],
                ip_awarded=r["ip_awarded"],
            )
            for r in unlocked_rows
        ],
        catalog=[AchievementWithProgress(**c) for c in catalog],
        total=len(catalog),
        unlocked_count=len(unlocked_rows),
    )

@router.post("/achievements/evaluate")
def evaluate_achievements(
    conn: sqlite3.Connection = Depends(get_db),
) -> dict:
    newly = ach_mod.evaluate_all(conn)
    return {"newly_unlocked": newly}

@router.get("/challenges/active", response_model=ChallengesActiveResponse)
def get_active_challenges(
    conn: sqlite3.Connection = Depends(get_db),
) -> ChallengesActiveResponse:
    ch_mod.ensure_active_challenges(conn)
    daily = gam_repo.get_active(conn, "daily")
    weekly = gam_repo.get_active(conn, "weekly")
    return ChallengesActiveResponse(
        daily=ActiveChallenge(**daily) if daily else None,
        weekly=ActiveChallenge(**weekly) if weekly else None,
    )


@router.get("/challenges/completed", response_model=ChallengesCompletedResponse)
def get_completed_challenges(
    limit: int = 20,
    conn: sqlite3.Connection = Depends(get_db),
) -> ChallengesCompletedResponse:
    rows = gam_repo.list_completed(conn, limit=limit)
    return ChallengesCompletedResponse(
        completed=[CompletedChallenge(**r) for r in rows]
    )


@router.post("/challenges/{kind}/reroll", response_model=ActiveChallenge)
def reroll_challenge_endpoint(
    kind: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> ActiveChallenge:
    try:
        new_active = ch_mod.reroll(conn, kind)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return ActiveChallenge(**new_active)