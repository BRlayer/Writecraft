-- 008_plots.sql — Story plots.
CREATE TABLE plots (
  id           TEXT PRIMARY KEY,
  project_uuid TEXT NOT NULL,
  title        TEXT NOT NULL,
  description  TEXT NOT NULL DEFAULT '',
  status       TEXT NOT NULL DEFAULT 'planned'
               CHECK (status IN ('planned','in_progress','done')),
  order_index  INTEGER NOT NULL DEFAULT 0,
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL
);
CREATE INDEX idx_plots_project ON plots(project_uuid);
CREATE INDEX idx_plots_order ON plots(project_uuid, order_index);