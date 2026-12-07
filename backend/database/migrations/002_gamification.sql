-- 002_gamification.sql — Gamification tables.
-- Configurable subsystem: all tables are optional; the app works if
-- gamification is disabled (state key 'enabled' = '0').

-- Key-value configuration for gamification.
CREATE TABLE gamification_state (
  key   TEXT PRIMARY KEY,
  value TEXT
);

-- Achievements unlocked by the user.
CREATE TABLE achievements_unlocked (
  id          TEXT PRIMARY KEY,
  unlocked_at TEXT NOT NULL,
  ip_awarded  INTEGER NOT NULL DEFAULT 0
);

-- Ledger of ink points earned/spent. Balance = SUM(amount).
CREATE TABLE ink_points_ledger (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  amount     INTEGER NOT NULL,
  reason     TEXT NOT NULL,
  metadata   TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX idx_ip_ledger_created ON ink_points_ledger(created_at);

-- Active challenges (one daily, one weekly per user in v1).
CREATE TABLE challenges_active (
  id          TEXT PRIMARY KEY,
  type        TEXT NOT NULL CHECK (type IN ('daily', 'weekly')),
  slug        TEXT,
  title       TEXT NOT NULL,
  description TEXT,
  goal_kind   TEXT NOT NULL,
  goal_value  INTEGER NOT NULL,
  difficulty  TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  ip_reward   INTEGER NOT NULL,
  started_at  TEXT NOT NULL,
  expires_at  TEXT NOT NULL,
  progress    INTEGER NOT NULL DEFAULT 0,
  is_custom   INTEGER NOT NULL DEFAULT 0
);

-- Completed challenges history.
CREATE TABLE challenges_completed (
  id           TEXT PRIMARY KEY,
  challenge_id TEXT NOT NULL,
  completed_at TEXT NOT NULL,
  ip_awarded   INTEGER NOT NULL DEFAULT 0
);

-- Global goals (daily_words, weekly_words). Project goals live in project.json.
CREATE TABLE goals (
  id      TEXT PRIMARY KEY,
  target  INTEGER NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1
);

-- In-app notifications (panel and toasts read from here).
CREATE TABLE notifications (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  kind       TEXT NOT NULL,
  title      TEXT NOT NULL,
  body       TEXT,
  read       INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX idx_notifications_read ON notifications(read);

-- Defaults.
INSERT INTO gamification_state (key, value) VALUES
  ('enabled', '1'),
  ('streaks_enabled', '1'),
  ('achievements_enabled', '1'),
  ('challenges_enabled', '1'),
  ('ip_enabled', '1'),
  ('daily_goal_enabled', '1'),
  ('weekly_goal_enabled', '1'),
  ('notifications_in_app', '1'),
  ('notifications_desktop', '0');

INSERT INTO goals (id, target, enabled) VALUES
  ('daily_words', 300, 1),
  ('weekly_words', 2000, 1);