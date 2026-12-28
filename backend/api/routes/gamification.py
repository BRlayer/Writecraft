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
    NotificationItem,
    NotificationsResponse,
    StatePatchRequest,
    UnreadCountResponse,
)
from backend.core.gamification import achievements as ach_mod
from backend.core.gamification import challenges as ch_mod
from backend.core.gamification import service as gam_service
from backend.database.repositories import gamification as gam_repo

router = APIRouter(prefix="/gamification", tags=["gamification"])

def _enrich_challenge_with_i18n(row: dict | None) -> dict | None:
    """Add title_es / description_es to a challenge row from the catalog.

    The active_challenges table stores only English text (title/description)
    because it's what's needed to evaluate and display in logs. For the UI
    we look up the slug in the catalog and attach the Spanish fields so the
    frontend can pickLocalized().
    """
    if not row:
        return None
    enriched = dict(row)
    enriched.setdefault("title_es", "")
    enriched.setdefault("description_es", "")
    slug = row.get("slug")
    if not slug:
        return enriched
    catalog = ch_mod._load_catalog()
    for kind in ("daily", "weekly"):
        for c in catalog.get(kind, []):
            if c.id == slug:
                enriched["title_es"] = c.title_es
                enriched["description_es"] = c.description_es
                return enriched
    return enriched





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

    # Map id -> title / title_es for resolving unlocked entries.
    title_by_id = {c["id"]: c["title"] for c in catalog}
    title_es_by_id = {c["id"]: c.get("title_es", "") for c in catalog}

    return AchievementsResponse(
        unlocked=[
            AchievementUnlocked(
                id=r["id"],
                title=title_by_id.get(r["id"]),
                title_es=title_es_by_id.get(r["id"]),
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
    daily = _enrich_challenge_with_i18n(gam_repo.get_active(conn, "daily"))
    weekly = _enrich_challenge_with_i18n(gam_repo.get_active(conn, "weekly"))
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

    # Build slug -> title / title_es maps from the catalog.
    catalog = ch_mod._load_catalog()
    title_by_slug: dict[str, str] = {}
    title_es_by_slug: dict[str, str] = {}
    for kind in ("daily", "weekly"):
        for c in catalog.get(kind, []):
            title_by_slug[c.id] = c.title
            title_es_by_slug[c.id] = c.title_es

    return ChallengesCompletedResponse(
        completed=[
            CompletedChallenge(
                id=r["id"],
                challenge_id=r["challenge_id"],
                title=title_by_slug.get(r["challenge_id"]),
                title_es=title_es_by_slug.get(r["challenge_id"]),
                completed_at=r["completed_at"],
                ip_awarded=r["ip_awarded"],
            )
            for r in rows
        ]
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
    enriched = _enrich_challenge_with_i18n(new_active)
    return ActiveChallenge(**enriched)

@router.get("/notifications", response_model=NotificationsResponse)
def get_notifications(
    unread_only: bool = False,
    limit: int = 20,
    conn: sqlite3.Connection = Depends(get_db),
) -> NotificationsResponse:
    rows = (
        gam_repo.list_unread(conn, limit=limit)
        if unread_only
        else gam_repo.list_notifications(conn, limit=limit)
    )
    return NotificationsResponse(
        notifications=[
            NotificationItem(
                id=r["id"],
                kind=r["kind"],
                title=r["title"],
                body=r["body"],
                read=bool(r["read"]),
                created_at=r["created_at"],
            )
            for r in rows
        ],
        unread_count=gam_repo.count_unread(conn),
    )


@router.get("/notifications/unread-count", response_model=UnreadCountResponse)
def get_unread_count(
    conn: sqlite3.Connection = Depends(get_db),
) -> UnreadCountResponse:
    return UnreadCountResponse(unread_count=gam_repo.count_unread(conn))


@router.post("/notifications/{notification_id}/read", status_code=204)
def mark_notification_read(
    notification_id: int,
    conn: sqlite3.Connection = Depends(get_db),
) -> None:
    gam_repo.mark_read(conn, notification_id)


@router.post("/notifications/read-all", status_code=204)
def mark_all_notifications_read(
    conn: sqlite3.Connection = Depends(get_db),
) -> None:
    gam_repo.mark_all_read(conn)

