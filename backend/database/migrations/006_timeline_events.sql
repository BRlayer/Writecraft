-- 006_timeline_events.sql — Timeline events.
CREATE TABLE timeline_events (
  id           TEXT PRIMARY KEY,
  project_uuid TEXT NOT NULL,
  title        TEXT NOT NULL,
  description  TEXT NOT NULL DEFAULT '',
  when_text    TEXT,
  order_index  INTEGER NOT NULL DEFAULT 0,
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL
);
CREATE INDEX idx_timeline_project ON timeline_events(project_uuid);
CREATE INDEX idx_timeline_order ON timeline_events(project_uuid, order_index);