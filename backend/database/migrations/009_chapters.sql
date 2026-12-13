-- 009_chapters.sql — Chapter planning.
CREATE TABLE chapters (
  id             TEXT PRIMARY KEY,
  project_uuid   TEXT NOT NULL,
  title          TEXT NOT NULL,
  summary        TEXT NOT NULL DEFAULT '',
  order_index    INTEGER NOT NULL DEFAULT 0,
  document_uuid  TEXT,
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL
);
CREATE INDEX idx_chapters_project ON chapters(project_uuid);
CREATE INDEX idx_chapters_order ON chapters(project_uuid, order_index);