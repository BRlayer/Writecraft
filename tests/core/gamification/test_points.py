"""Tests for IP calculations (pure functions)."""

from __future__ import annotations

from backend.core.gamification import points


def test_streak_day_reward_basic():
    assert points.streak_day_reward(1) == 2
    assert points.streak_day_reward(10) == 20
    assert points.streak_day_reward(100) == 200


def test_streak_day_reward_capped():
    assert points.streak_day_reward(150) == 200
    assert points.streak_day_reward(500) == 200


def test_streak_day_reward_zero():
    assert points.streak_day_reward(0) == 0
    assert points.streak_day_reward(-1) == 0


def test_project_completion_reward():
    assert points.project_completion_reward(100) == 50
    assert points.project_completion_reward(250) == 100  # >= 250 falls in next tier
    assert points.project_completion_reward(500) == 250
    assert points.project_completion_reward(1000) == 500
    assert points.project_completion_reward(5000) == 1000
    assert points.project_completion_reward(50000) == 1000


def test_streak_recovery_cost():
    # 10-day streak → would earn 20 → cost 2/3 ≈ 13
    assert points.streak_recovery_cost(10) == 13
    # 1-day streak → would earn 2 → cost 2/3 ≈ 1
    assert points.streak_recovery_cost(1) == 1
    assert points.streak_recovery_cost(0) == 0


def test_recovered_streak_length():
    assert points.recovered_streak_length(10) == 5
    assert points.recovered_streak_length(1) == 1
    assert points.recovered_streak_length(0) == 1