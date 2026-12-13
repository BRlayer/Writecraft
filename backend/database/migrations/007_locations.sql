-- 007_locations.sql — Worldbuilding / Locations.
-- Locations belong to a project and can be nested (world -> region -> city ->
-- building -> other). The hierarchy is optional: parent_location_id can be NULL.

CREATE TABLE locations (
  id                  TEXT PRIMARY KEY,
  project_uuid        TEXT NOT NULL,
  name                TEXT NOT NULL,
  kind                TEXT NOT NULL DEFAULT 'other'
                      CHECK (kind IN ('world','region','city','building','other')),
  description         TEXT NOT NULL DEFAULT '',
  parent_location_id  TEXT,
  notes               TEXT,
  created_at          TEXT NOT NULL,
  updated_at          TEXT NOT NULL
);

CREATE INDEX idx_locations_project ON locations(project_uuid);
CREATE INDEX idx_locations_parent ON locations(parent_location_id);