"""Schemas for the gamification endpoints."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict


class IpSummary(BaseModel):
    balance: int
    earned: int
    spent: int


class GoalInfo(BaseModel):
    target: int
    enabled: bool


class GamificationStateResponse(BaseModel):
    state: dict[str, str]
    goals: dict[str, GoalInfo]
    ip: IpSummary


class StatePatchRequest(BaseModel):
    model_config = ConfigDict(extra="allow")
    # Arbitrary keys; the service filters unknown ones.


class GoalPatchRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    target: int
    enabled: bool = True


class AchievementUnlocked(BaseModel):
    id: str
    title: str | None = None
    title_es: str | None = None
    unlocked_at: str
    ip_awarded: int

class AchievementsResponse(BaseModel):
    unlocked: list[AchievementUnlocked]
    catalog: list[AchievementWithProgress]
    total: int
    unlocked_count: int

class AchievementWithProgress(BaseModel):
    id: str
    category: str
    title: str
    description: str
    title_es: str | None = None
    description_es: str | None = None
    ip_reward: int
    unlocked: bool
    progress: int
    target: int


class ActiveChallenge(BaseModel):
    id: str
    type: str
    slug: str | None
    title: str
    description: str | None
    title_es: str | None = None
    description_es: str | None = None
    goal_kind: str
    goal_value: int
    difficulty: str
    ip_reward: int
    started_at: str
    expires_at: str
    progress: int


class CompletedChallenge(BaseModel):
    id: str
    challenge_id: str
    title: str | None = None
    title_es: str | None = None
    completed_at: str
    ip_awarded: int


class ChallengesActiveResponse(BaseModel):
    daily: ActiveChallenge | None
    weekly: ActiveChallenge | None



class ChallengesCompletedResponse(BaseModel):
    completed: list[CompletedChallenge]


class NotificationItem(BaseModel):
    id: int
    kind: str
    title: str
    body: str | None
    read: bool
    created_at: str


class NotificationsResponse(BaseModel):
    notifications: list[NotificationItem]
    unread_count: int


class UnreadCountResponse(BaseModel):
    unread_count: int