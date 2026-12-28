-- 011: allow projects.status = 'completed'
--
-- The original CHECK on projects.status only allowed ('active', 'archived',
-- 'trashed'). Adding the 'completed' state to the model (ProjectManifest /
-- KNOWN_PROJECT_STATUSES) without updating the table left the DB unable to
-- store the new state, which made POST /api/projects/{uuid}/complete fail
-- with an IntegrityError when reindexing.
--
-- SQLite cannot alter a CHECK constraint in place, so we rebuild the table:
-- create a new one with the widened CHECK, copy rows, drop the old, rename.

PRAGMA foreign_keys=OFF;

CREATE TABLE projects_new (
  uuid        TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  type        TEXT NOT NULL,
  template    TEXT,
  status      TEXT NOT NULL DEFAULT 'active'
              CHECK (status IN ('active', 'archived', 'trashed', 'completed')),
  path        TEXT NOT NULL,
  word_goal   INTEGER,
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);

INSERT INTO projects_new (uuid, name, type, template, status, path, word_goal, created_at, updated_at)
SELECT uuid, name, type, template, status, path, word_goal, created_at, updated_at
FROM projects;

DROP TABLE projects;

ALTER TABLE projects_new RENAME TO projects;

-- Recreate the index that lived on the old table.
CREATE INDEX idx_projects_status ON projects(status);

PRAGMA foreign_keys=ON;