"""Ink Points calculations. Pure functions, no DB access.

The actual ledger writes happen in gamification/service.py; this module only
decides the amounts.
"""

from __future__ import annotations

# Fixed rewards.
DAILY_GOAL_REWARD = 10
WEEKLY_GOAL_REWARD = 50
FIRST_SESSION_OF_DAY_REWARD = 3

# Streak day reward: +2 per streak day, capped at 200.
STREAK_PER_DAY = 2
STREAK_MAX_REWARD = 200

# Reroll costs.
REROLL_DAILY_COST = 50
REROLL_WEEKLY_COST = 150

# Project completion tiers: (max_words, ip).
PROJECT_COMPLETION_TIERS = [
    (250, 50),      # < 250 words → 50 IP
    (500, 100),     # 250-500 → 100 IP
    (1000, 250),    # 500-1000 → 250 IP
    (5000, 500),    # 1000-5000 → 500 IP
    (float("inf"), 1000),  # > 5000 → 1000 IP
]

# Streak recovery: only allowed within this many days of the break.
STREAK_RECOVERY_WINDOW_DAYS = 2


def streak_day_reward(streak_length: int) -> int:
    """IP for closing a session on a given streak day."""
    if streak_length <= 0:
        return 0
    return min(STREAK_PER_DAY * streak_length, STREAK_MAX_REWARD)


def project_completion_reward(total_words: int) -> int:
    """IP awarded for completing a project of the given total word count."""
    for max_words, ip in PROJECT_COMPLETION_TIERS:
        if total_words < max_words:
            return ip
    return PROJECT_COMPLETION_TIERS[-1][1]


def streak_recovery_cost(lost_streak: int) -> int:
    """IP cost to recover a broken streak. 2/3 of what you would have earned that day."""
    if lost_streak <= 0:
        return 0
    # What you would have earned that day:
    would_earn = STREAK_PER_DAY * lost_streak
    # Cost is 2/3 of that.
    return max(1, round(would_earn * 2 / 3))


def recovered_streak_length(lost_streak: int) -> int:
    """After paying, the streak is restored to half its length (rounded down)."""
    return max(1, lost_streak // 2)