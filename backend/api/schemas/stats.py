"""Schemas for the stats endpoints."""

from __future__ import annotations

from pydantic import BaseModel


class OverviewResponse(BaseModel):
    total_words_written: int
    total_active_seconds: int
    total_sessions: int
    total_active_days: int

    current_streak: int
    best_streak: int

    record_words_in_a_day: int
    record_words_in_a_session: int
    record_words_in_a_week: int

    # Averages
    avg_words_per_active_day: float
    avg_words_per_session: float
    avg_seconds_per_session: float

    # Counts
    total_challenges_completed: int = 0


class DailyActivity(BaseModel):
    date: str
    net_words: int
    active_seconds: int
    sessions_count: int


class WeeklyResponse(BaseModel):
    days: list[DailyActivity]


class RecentSession(BaseModel):
    id: int
    project_uuid: str | None
    document_uuid: str | None
    document_title: str | None
    started_at: str
    ended_at: str | None
    active_seconds: int
    net_words: int


class TodayResponse(BaseModel):
    date: str
    net_words: int
    active_seconds: int
    sessions_count: int


class RecentDocument(BaseModel):
    uuid: str
    project_uuid: str
    project_name: str | None
    path: str
    title: str
    word_count: int
    updated_at: str

class MonthlyActivity(BaseModel):
    month: str
    net_words: int
    active_seconds: int
    sessions_count: int
    active_days: int


class MonthlyResponse(BaseModel):
    months: list[MonthlyActivity]