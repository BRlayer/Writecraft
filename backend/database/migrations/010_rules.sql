-- 010_rules.sql — World rules (magic, curses, laws, customs).
-- A rule belongs to a project. It can have:
--   - a category (magic, curse, law, prophecy, taboo, custom, other)
--   - a scope (world, character, location, group)
--   - a scope_uuid (if scope is character or location)
--   - free-form tags
--   - affected characters (many-to-many)
--   - an active flag + status_note (to mark broken/lifted rules)
--   - a consequence (what happens if the rule is broken)
--   - an exception_of (if this rule is an exception to another rule)

CREATE TABLE rules (
  id            TEXT PRIMARY KEY,
  project_uuid  TEXT NOT NULL,
  title         TEXT NOT NULL,
  description   TEXT NOT NULL DEFAULT '',
  category      TEXT NOT NULL DEFAULT 'other'
                CHECK (category IN ('magic','curse','law','prophecy','taboo','custom','other')),
  scope         TEXT NOT NULL DEFAULT 'world'
                CHECK (scope IN ('world','character','location','group')),
  scope_uuid    TEXT,
  consequence   TEXT NOT NULL DEFAULT '',
  status_note   TEXT NOT NULL DEFAULT '',
  exception_of  TEXT,
  active        INTEGER NOT NULL DEFAULT 1,
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
);

CREATE INDEX idx_rules_project ON rules(project_uuid);
CREATE INDEX idx_rules_category ON rules(category);
CREATE INDEX idx_rules_scope ON rules(scope, scope_uuid);

-- Many-to-many: rules <-> characters.
CREATE TABLE rule_characters (
  rule_id      TEXT NOT NULL,
  character_id TEXT NOT NULL,
  PRIMARY KEY (rule_id, character_id),
  FOREIGN KEY (rule_id) REFERENCES rules(id) ON DELETE CASCADE,
  FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
);

CREATE INDEX idx_rule_characters_char ON rule_characters(character_id);

-- Tags for rules (free-form).
CREATE TABLE rule_tags (
  rule_id TEXT NOT NULL,
  tag     TEXT NOT NULL,
  PRIMARY KEY (rule_id, tag),
  FOREIGN KEY (rule_id) REFERENCES rules(id) ON DELETE CASCADE
);

CREATE INDEX idx_rule_tags_tag ON rule_tags(tag);