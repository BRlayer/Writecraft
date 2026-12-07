-- 001_init.sql — initial schema for Writecraft.
-- SQLite is an index and structured log, not the source of truth for content.
-- All tables here must be reconstructible from the filesystem (see PROJECT.md §13).

-- Projects: index of project.json manifests.
CREATE TABLE projects (
  uuid        TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  type        TEXT NOT NULL,
  template    TEXT,
  status      TEXT NOT NULL DEFAULT 'active'
              CHECK (status IN ('active', 'archived', 'trashed')),
  path        TEXT NOT NULL,
  word_goal   INTEGER,
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);

CREATE INDEX idx_projects_status ON projects(status);

-- Documents: index of .md files and their sidecars.
CREATE TABLE documents (
  uuid         TEXT PRIMARY KEY,
  project_uuid TEXT NOT NULL REFERENCES projects(uuid) ON DELETE CASCADE,
  path         TEXT NOT NULL,
  title        TEXT NOT NULL,
  format       TEXT NOT NULL DEFAULT 'markdown',
  content_hash TEXT,
  word_count   INTEGER NOT NULL DEFAULT 0,
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL,
  UNIQUE (project_uuid, path)
);

CREATE INDEX idx_documents_project ON documents(project_uuid);

-- Writing sessions: the log of writing activity (§8.3).
CREATE TABLE writing_sessions (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  project_uuid  TEXT REFERENCES projects(uuid) ON DELETE SET NULL,
  document_uuid TEXT REFERENCES documents(uuid) ON DELETE SET NULL,
  started_at    TEXT NOT NULL,
  ended_at      TEXT,
  active_seconds INTEGER NOT NULL DEFAULT 0,
  words_before  INTEGER NOT NULL DEFAULT 0,
  words_after   INTEGER NOT NULL DEFAULT 0,
  net_words     INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX idx_sessions_started ON writing_sessions(started_at);
CREATE INDEX idx_sessions_project ON writing_sessions(project_uuid);

-- Daily aggregated activity: a cache derived from writing_sessions.
-- Reconstructible; used by Dashboard/Progress to avoid GROUP BY on every load.
CREATE TABLE activity_daily (
  date           TEXT PRIMARY KEY,
  words_written  INTEGER NOT NULL DEFAULT 0,
  words_deleted  INTEGER NOT NULL DEFAULT 0,
  net_words      INTEGER NOT NULL DEFAULT 0,
  active_seconds INTEGER NOT NULL DEFAULT 0,
  sessions_count INTEGER NOT NULL DEFAULT 0
);

-- Trash: soft-deleted projects and documents (§4.4).
CREATE TABLE trash (
  uuid          TEXT PRIMARY KEY,
  kind          TEXT NOT NULL CHECK (kind IN ('project', 'document')),
  original_path TEXT NOT NULL,
  trashed_at    TEXT NOT NULL
);

-- App metadata: version, schema epoch, anything for diagnostics.
CREATE TABLE app_meta (
  key   TEXT PRIMARY KEY,
  value TEXT
);

INSERT INTO app_meta (key, value) VALUES
  ('app_version', '0.1.0'),
  ('schema_epoch', '1');