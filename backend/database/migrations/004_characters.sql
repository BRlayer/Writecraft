-- 004_characters.sql — Character Manager.
-- Characters belong to a project. They are structured data, not prose, so they
-- live in SQLite (queried, filtered, related) rather than in .md files.

CREATE TABLE characters (
  id            TEXT PRIMARY KEY,
  project_uuid  TEXT NOT NULL,
  name          TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'supporting'
                CHECK (role IN ('protagonist', 'antagonist', 'supporting', 'minor')),
  description   TEXT NOT NULL DEFAULT '',
  age           TEXT,
  appearance    TEXT,
  motivation    TEXT,
  background    TEXT,
  notes         TEXT,
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
);

CREATE INDEX idx_characters_project ON characters(project_uuid);
CREATE INDEX idx_characters_role ON characters(role);