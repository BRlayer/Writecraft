-- 005_relationships.sql — Relationships between characters.
-- A relationship goes from one character to another. If bidirectional = 1,
-- the relationship is mutual (friendship, family); otherwise it's directed
-- (mentor -> apprentice).

CREATE TABLE relationships (
  id                 TEXT PRIMARY KEY,
  project_uuid       TEXT NOT NULL,
  from_character_id  TEXT NOT NULL,
  to_character_id    TEXT NOT NULL,
  kind               TEXT NOT NULL DEFAULT 'other'
                     CHECK (kind IN ('family','friend','enemy','romantic','mentor','rival','other')),
  description        TEXT NOT NULL DEFAULT '',
  bidirectional      INTEGER NOT NULL DEFAULT 0,
  created_at         TEXT NOT NULL,
  updated_at         TEXT NOT NULL
);

CREATE INDEX idx_relationships_project ON relationships(project_uuid);
CREATE INDEX idx_relationships_from ON relationships(from_character_id);
CREATE INDEX idx_relationships_to ON relationships(to_character_id);