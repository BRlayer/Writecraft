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
    unlocked_at: str
    ip_awarded: int


class AchievementWithProgress(BaseModel):
    id: str
    category: str
    title: str
    description: str
    ip_reward: int
    unlocked: bool
    progress: int
    target: int


class AchievementsResponse(BaseModel):
    unlocked: list[AchievementUnlocked]
    catalog: list[AchievementWithProgress]
    total: int
    unlocked_count: int