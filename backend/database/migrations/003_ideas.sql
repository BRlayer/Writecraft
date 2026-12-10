-- 003_ideas.sql — Idea Vault.
-- Ideas are global (not tied to a project by default), but can be associated
-- with one. They live in SQLite because they're ephemeral, not final content.
-- When converted to a document, the .md is created in the project and the
-- idea keeps a reference to the created document.

CREATE TABLE ideas (
  id            TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  content       TEXT NOT NULL,
  category      TEXT NOT NULL DEFAULT 'idea'
                CHECK (category IN (
                  'idea', 'phrase', 'metaphor', 'title', 'character',
                  'plot', 'scene', 'reflection', 'fragment', 'concept'
                )),
  tags          TEXT NOT NULL DEFAULT '[]',   -- JSON array
  status        TEXT NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'developed', 'archived')),
  project_uuid  TEXT,
  document_uuid TEXT,
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
);

CREATE INDEX idx_ideas_status ON ideas(status);
CREATE INDEX idx_ideas_project ON ideas(project_uuid);
CREATE INDEX idx_ideas_category ON ideas(category);