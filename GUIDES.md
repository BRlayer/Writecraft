# Writecraft — Customization Guide

This guide explains how to make Writecraft your own: change the look, add templates,
extend gamification, modify the editor, and more. It's written for people who are
comfortable editing files and running commands. No prior knowledge of the codebase
is required, but basic familiarity with HTML, CSS, JSON, and Markdown helps.

> **Back up `data/` before experimenting.** Most changes here are safe, but
> templates and folder structures can affect your projects.

## Table of contents

- [Project templates](#project-templates)
- [Themes](#themes)
- [Accent colors](#accent-colors)
- [Typography and design tokens](#typography-and-design-tokens)
- [Achievements](#achievements)
- [Challenges](#challenges)
- [Project folder structure](#project-folder-structure)
- [Editor formats (serializer/loader)](#editor-formats-serializerloader)
- [Gamification rules](#gamification-rules)
- [Running tests and contributing](#running-tests-and-contributing)

---

## Project templates

Templates are folders under `templates/`. When a project is created from a template,
its `structure/` tree is copied into the new project.

### Add a new template

1. Create a folder under `templates/<category>/<name>/`.
   - `<category>` is free-form, e.g. `narrative`, `poetry`, `custom`.
   - `<name>` is the template identifier, e.g. `three_act_novel`.
2. Add a `template.json` inside it:

   ```json
   {
     "schema_version": 1,
     "name": "My Template",
     "description": "A short description shown in the UI.",
     "project_type": "narrative",
     "builtin": false
   }
   ```

   - `project_type` must be one of: `narrative`, `poetry`, `essay`, `academic`,
     `personal`, `custom`.
   - `builtin: false` marks it as a user template (informational only).

3. Add a `structure/` folder with the files and folders to copy:

   ```
   templates/narrative/three_act_novel/
   ├── template.json
   └── structure/
       ├── Documents/
       │   ├── Act_I.md
       │   ├── Act_II.md
       │   └── Act_III.md
       └── Notes/
           └── Outline.md
   ```

   - Only `.md` files get a sidecar and are indexed. Other files are copied as-is.
   - `.gitkeep` files are skipped.
   - The `.writecraft/` folder is never copied (it's created automatically).

4. Reload the app. The template appears in Settings → New project → Template.

### Edit an existing template

Edit the files under `templates/<category>/<name>/structure/`. New projects created
from that template will use the updated structure. **Existing projects are not
affected.**

### Remove a template

Delete the folder `templates/<category>/<name>/`. Existing projects created from it
are not affected.

---

## Themes

Themes are CSS overrides of semantic tokens. The default is Paper. The others are
Ivory, Sage, Midnight.

### How themes work

`frontend/css/tokens.css` defines:

- **Primitives**: raw values (colors, sizes, fonts).
- **Semantic tokens**: roles like `--bg`, `--surface`, `--text`, `--accent`.
- **Themes**: blocks like `[data-theme="paper"] { --bg: #f5f2eb; ... }` that override
  semantic tokens.

When you switch theme in Settings, `data-theme` on `<html>` changes, and CSS variables
re-resolve. Everything using `var(--bg)`, `var(--text)`, etc. updates automatically.

### Add a new theme

1. In `frontend/css/tokens.css`, add a block at the end:

   ```css
   [data-theme="mytheme"] {
     --bg: #f0f0f0;
     --bg-subtle: #e0e0e0;
     --surface: #ffffff;
     --surface-hover: #f8f8f8;
     --text: #1a1a1a;
     --text-muted: #555555;
     --text-subtle: #888888;
     --border: #d0d0d0;
     --border-strong: #b0b0b0;
     --accent: #6b7f5e;
     --accent-strong: #556b4a;
     --accent-subtle: #e3e8de;
     --on-accent: #ffffff;
     --danger: #a8443a;
     --danger-subtle: #f5e3e0;
     --success: #4f7a4a;
     --success-subtle: #e4ede2;
     --warning: #9a6b2f;
     --warning-subtle: #f2e8d8;
   }
   ```

   You don't need to override every token. Missing ones fall back to `:root` (Paper).

2. In `frontend/src/views/settings/AppearanceTab.js`, add it to the `THEMES` array:

   ```javascript
   const THEMES = [
     // ...
     { id: 'mytheme', label: 'My Theme' },
   ]
   ```

3. In `frontend/css/layout.css`, add a preview swatch:

   ```css
   .theme-preview-mytheme { background: #f0f0f0; }
   ```

4. Reload. The theme appears in Settings → Appearance.

### Contrast

Keep WCAG AA: text on background must have a contrast ratio ≥ 4.5:1. Use a contrast
checker (e.g. WebAIM Contrast Checker) to validate `--text` on `--bg` and
`--accent-strong` on `--on-accent`.

---

## Accent colors

Accents override the accent tokens on top of any theme.

### Add a new accent

1. In `frontend/css/tokens.css`, add a block:

   ```css
   [data-accent="myaccent"] {
     --accent: #d97757;
     --accent-strong: color-mix(in srgb, #d97757 80%, black);
     --accent-subtle: color-mix(in srgb, #d97757 15%, var(--bg));
     --on-accent: #ffffff;
   }
   ```

   Using `color-mix` makes `--accent-subtle` adapt to the current theme's background.

2. In `frontend/src/views/settings/AppearanceTab.js`, add it to `ACCENTS`:

   ```javascript
   const ACCENTS = [
     // ...
     { id: 'myaccent', label: 'My Accent', color: '#d97757' },
   ]
   ```

3. Reload. The accent appears in Settings → Appearance.

---

## Typography and design tokens

The font stack is defined in `frontend/css/tokens.css`:

```css
--font-ui: "Inter", "Roboto", system-ui, sans-serif;
--font-reading: "Literata", Georgia, serif;
```

To change the editor font:

1. Download the `.woff2` (or `.ttf`) file.
2. Put it in `frontend/assets/fonts/`.
3. Add an `@font-face` in `tokens.css`:

   ```css
   @font-face {
     font-family: "My Font";
     src: url("../assets/fonts/MyFont-Variable.woff2") format("woff2-variations");
     font-weight: 100 900;
     font-display: swap;
   }
   ```

4. Update `--font-reading` (or `--font-ui`):

   ```css
   --font-reading: "My Font", Georgia, serif;
   ```

5. Reload.

Sizes, spacing, radii, shadows are also tokens. Change them in `:root` of `tokens.css`.

---

## Achievements

The catalog lives in `backend/core/gamification/achievements.json`.

### Add an achievement

Add an entry to the `achievements` array:

```json
{
  "id": "words_5k",
  "category": "volume",
  "title": "5K Words",
  "description": "Write 5,000 words in total.",
  "condition": { "kind": "total_words", "gte": 5000 },
  "ip_reward": 200
}
```

- `id` must be unique. Once unlocked, it's stored in the DB; changing the ID later
  means the user can unlock it again.
- `category` is free-form. Existing categories: `first_steps`, `consistency`,
  `volume`, `sessions`, `projects`, `active_days`. New categories appear as new
  groups in the UI.
- `condition.kind` must be one of:
  - `total_words` — total words written.
  - `total_sessions` — completed writing sessions.
  - `total_active_days` — days with at least one session.
  - `total_projects` — projects created.
  - `total_completed_projects` — projects marked completed.
  - `total_documents` — documents indexed.
  - `current_streak` — current streak length.
- `condition.gte` is the threshold.
- `ip_reward` is the IP granted.

Reload the app. The new achievement appears in `#/achievements` with progress.

### Remove an achievement

Delete the entry from the JSON. Already-unlocked achievements remain in the DB
(informational only).

---

## Challenges

The catalog lives in `backend/core/gamification/challenges.json`.

### Add a daily or weekly challenge

Add an entry to `daily` or `weekly`:

```json
{
  "id": "daily_write_800",
  "title": "Write 800 words",
  "description": "Write at least 800 words today.",
  "goal": { "kind": "words_today", "gte": 800 },
  "difficulty": "hard",
  "ip_reward": 70
}
```

- `goal.kind` must be one of:
  - `words_today`, `seconds_today`, `sessions_today`.
  - `words_this_week`, `active_days_this_week`, `sessions_this_week`.
- `difficulty` is `easy`, `medium`, or `hard` (informational).
- `ip_reward` is the IP granted.

Reload. The challenge enters the rotation pool (chosen randomly, avoiding recent
repeats).

### Change reroll costs

In `backend/core/gamification/points.py`:

```python
REROLL_DAILY_COST = 50
REROLL_WEEKLY_COST = 150
```

### Change streak rewards

In the same file:

```python
STREAK_PER_DAY = 2
STREAK_MAX_REWARD = 200
```

### Change project completion tiers

In the same file:

```python
PROJECT_COMPLETION_TIERS = [
    (250, 50),
    (500, 100),
    (1000, 250),
    (5000, 500),
    (float("inf"), 1000),
]
```

Each tuple is `(max_words_exclusive, ip_reward)`.

---

## Project folder structure

Every project has standard folders:

```
<project>/
├── project.json
├── Documents/
├── Notes/
├── Characters/
├── Settings/
├── Timeline/
├── Resources/
└── .writecraft/
    ├── versions/
    ├── trash/
    └── recovery/
```

To change which folders are created for every new project, edit
`backend/core/projects/project.py`:

```python
STANDARD_SUBFOLDERS = (
    "Documents",
    "Notes",
    "Characters",
    "Settings",
    "Timeline",
    "Resources",
)

WRITECRAFT_SUBFOLDERS = (
    "versions",
    "trash",
    "recovery",
)
```

The indexer indexes **all** `.md` files under the project (except `.writecraft/`).
Folders without documents don't appear in the editor's Explorer unless you create
them via the "+ Folder" button, but their `.md` files, once created, are indexed
and shown.

---

## Editor formats (serializer/loader)

Writecraft uses Tiptap as the visual editor and Markdown as the storage format.
Because `@tiptap/markdown` does not handle some things (alignment, font size), we
have custom serializers and loaders.

- `frontend/src/editor/serializer.js` — converts ProseMirror JSON to Markdown. It
  emits aligned blocks as `<p align="center">…</p>` and sized text as
  `<span style="font-size: 14pt">…</span>`.
- `frontend/src/editor/loader.js` — converts Markdown to ProseMirror JSON. It
  pre-processes aligned blocks with placeholders, parses, then restores alignment.

To add a new format:

1. Add a Tiptap extension to `createEditor` in `frontend/src/editor/createEditor.js`.
2. Teach the serializer to emit it in Markdown or HTML-inline.
3. Teach the loader to parse it (either via Tiptap's `parseHTML` or a placeholder
   like the alignment one).
4. Add a toolbar button in `frontend/src/editor/toolbar.js`.
5. Add a fixture to the round-trip tests if you want to guard against regressions.

---

## Gamification rules

Most rules live in `backend/core/gamification/points.py`:

- `DAILY_GOAL_REWARD`, `WEEKLY_GOAL_REWARD`, `FIRST_SESSION_OF_DAY_REWARD`.
- `STREAK_PER_DAY`, `STREAK_MAX_REWARD`.
- `REROLL_DAILY_COST`, `REROLL_WEEKLY_COST`.
- `PROJECT_COMPLETION_TIERS`.
- `STREAK_RECOVERY_WINDOW_DAYS`.

Change the constants and reload.

To disable gamification entirely: Settings → Gamification → "Gamification enabled"
toggle. Or set `gamification_state.enabled = '0'` in the DB.

---

## Spellcheck

### Browser spellcheck (implemented)

Writecraft enables the browser's built-in spellchecker with `lang="es"` (Spanish).
Toggle it in Settings → Editor → Spellcheck.

### LanguageTool (planned)

For advanced grammar and style checking in Spanish, Writecraft will integrate
[LanguageTool](https://languagetool.org/) running **locally** (no cloud, no data
leaves your machine).

This is not implemented yet. When it is, it will:

1. Require Java 17+ and the LanguageTool server running on `http://localhost:8081`.
2. Be opt-in via Settings → Editor → "Advanced spellcheck (LanguageTool)".
3. Send only the current paragraph or selection to the local server.

To install LanguageTool locally (for when the integration is ready):

```bash
# Download from https://languagetool.org/download/
# Unpack, then run:
java -jar languagetool-server.jar --port 8081
```
The integration will check GET `http://localhost:8081/v2/languages` to confirm
the server is up, and fall back gracefully if not.

---

## Running tests and contributing

### Run the test suite

```bash
uv run pytest -v
uv run ruff check .
```

The suite has ~300 tests covering storage, indexing, API, sessions, stats,
gamification.

### Add a new endpoint

1. Create or extend a repo in `backend/database/repositories/`.
2. Add a Pydantic schema in `backend/api/schemas/`.
3. Add the route in `backend/api/routes/`.
4. Include the router in `main.py`.
5. Add tests in `tests/api/`.

### Add a new view

1. Create `frontend/src/views/MyView.js` exporting a `renderMyView(container)` async
   function.
2. Add a route in `frontend/src/main.js`.
3. Add an item to `NAV_ITEMS` in `frontend/src/components/Sidebar.js`.
4. Add the icon function.
5. Style in `frontend/css/layout.css`.

### Database migrations

Add a new file to `backend/database/migrations/` named `003_*.sql`, `004_*.sql`,
etc. The migration runner applies pending ones on startup and records them in
`schema_migrations`. **Never edit an applied migration; add a new one.**

### Code style

- Python: Ruff (line length 100, target py313).
- JavaScript: ES modules, no framework, no build step for the frontend except Vite.

---

## Backups and data safety

Your data lives in `data/`:

- `data/projects/` — your projects (Markdown + sidecars + manifest).
- `data/writecraft.db` — the index (rebuildable from projects).
- `data/backups/` — automatic backups (not yet implemented; back up manually).

Before experimenting with templates or folder structures, back up `data/`:

```bash
tar czf writecraft-backup-$(date +%F).tar.gz data/
```

If you delete `writecraft.db`, the app rebuilds it from `data/projects/` on next
start. Session history, stats and gamification progress live only in the DB and
will be lost.

---

*This guide is a living document. As Writecraft evolves, new customization points
will be added here.*