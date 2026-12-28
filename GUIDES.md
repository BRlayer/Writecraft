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
- [Internationalization (i18n)](#internationalization-i18n)
- [Achievements](#achievements)
- [Challenges](#challenges)
- [Toolkit taxonomies](#toolkit-taxonomies)
- [Project folder structure](#project-folder-structure)
- [Editor formats (serializer/loader)](#editor-formats-serializerloader)
- [Gamification rules](#gamification-rules)
- [Spellcheck](#spellcheck)
- [Running tests and contributing](#running-tests-and-contributing)
- [Backups and data safety](#backups-and-data-safety)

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

## Internationalization (i18n)

Writecraft ships with two locales: **English (`en`)** and **Spanish (`es`)**.
The system is small and has no external dependencies.

### How it works

- **Dictionaries** live in `frontend/src/i18n/en.json` and `frontend/src/i18n/es.json`.
  Keys are flat, dot-separated (`nav.dashboard`, `dashboard.newProject`,
  `rules.deleteError`), and values can contain `{placeholder}` interpolations
  (`"Could not save: {detail}"`).
- **Runtime** lives in `frontend/src/i18n/index.js`:
  - `t(key, params?)` — translate, with fallback to English (and then to the key
    itself if it's missing everywhere).
  - `setLocale(locale)` — persists to `localStorage` (`writecraft.locale`),
    updates `<html lang>`, and fires `writecraft:locale-changed` on `window`.
  - `getLocale()` — returns the current locale.
  - `initLocale()` — called once in `main.js`; reads `localStorage` or falls back
    to `navigator.language` (`es*` → `es`, else `en`).
  - `pickLocalized(obj, field)` — for backend objects with `field` and
    `field_<locale>` (e.g. `title` / `title_es`), returns the localized one if it
    exists, else falls back to the base field.
- **Re-render**: `main.js` listens to `writecraft:locale-changed` and calls
  `router._handleRoute()` so the active view re-renders with the new locale.
  Views are cheap to re-render (data lives in the API), so no fine-grained
  subscription is needed.
- **Language selector**: Settings → Appearance → Language.

### Add a new string

1. Add the key to `frontend/src/i18n/en.json`:

   ```json
   "myArea.myLabel": "My label"
   ```

2. Add the same key to `frontend/src/i18n/es.json`:

    ```json
    "myArea.myLabel": "Mi etiqueta"
    ```

3. In the view/component, import `t` and call it:

    ```js
    import { t } from '../i18n/index.js'
    // ...
    const label = t('myArea.myLabel')
    ```

- For interpolation:

    ```js
    t('rules.deleteError', { detail: err.message })
    // en.json: "rules.deleteError": "Could not delete: {detail}"
    ```

> Important: t does not escape HTML. If you pass a value, escape it
> yourself with escapeHtml(...) before interpolating, or you'll get XSS in the
> template.

### Add a new locale

Create `frontend/src/i18n/xx.json` (copy en.json as a starting point).

In `frontend/src/i18n/index.js`:

  ```js
  import xx from './xx.json'
  const DICTS = { en, es, xx }
  const SUPPORTED = ['en', 'es', 'xx']
  ```

That's it! The selector will now display `xx`.

You may also want to add a `label` key named `settings.appearance.languageXx` to both `en.json` and `es.json`, and use it in `AppearanceTab.js`.

For the catalogs (`achievements.json` and `challenges.json`), add `title_xx` and `description_xx` to each entry (see Achievements and Challenges below).

The existing `pickLocalized(obj, 'title')` function will automatically select these fields.


**Locale-aware formatting (optional)**

Currently, `toLocaleDateString()` and `toLocaleString()` use the browser's locale rather than Writecraft's selected language.

If you want dates and numbers to follow the application's language instead, pass the locale explicitly:

```js
import { getLocale } from '../i18n/index.js'

const tag = getLocale() === 'es' ? 'es-ES' : 'en-US'

date.toLocaleDateString(tag, { weekday: 'short' })
```

This is optional and has not been applied everywhere yet. The codebase still uses `undefined` 
(browser default) in several places, such as Dashboard dates, charts, and other formatting operations.

---

## Achievements

The catalog is located at `backend/core/gamification/achievements.json`.

### Add an achievement

To create a new achievement, add an entry to the `achievements` array:

```json
{
  "id": "words_5k",
  "category": "volume",
  "title": "5K Words",
  "title_es": "5.000 palabras",
  "description": "Write 5,000 words in total.",
  "description_es": "Escribe 5.000 palabras en total.",
  "condition": { "kind": "total_words", "gte": 5000 },
  "ip_reward": 200
}
```

Keep the following considerations in mind when defining an achievement:

- **`id`** must be unique. Once an achievement is unlocked, its ID is stored in the database. 
Changing it later allows the user to unlock it again.
- **`category`** is a free-form value. The existing categories are `first_steps`, `consistency`, `volume`, 
`sessions`, `projects` and `active_days`. Each new category automatically appears as a separate group in the UI.

  Category labels are localized in `frontend/src/views/AchievementsView.js`, inside the `categoryLabels` object. 
  If you introduce a new category, add its corresponding `achievements.category.<name>` key to both `en.json` and `es.json`. 
  Otherwise, the UI will display the raw category ID as a fallback.

- **`condition.kind`** determines what the achievement tracks. It must be one of the following:

  - `total_words` — Total words written.
  - `total_sessions` — Completed writing sessions.
  - `total_active_days` — Days with at least one writing session.
  - `total_projects` — Projects created.
  - `total_completed_projects` — Projects marked as completed.
  - `total_documents` — Documents indexed.
  - `current_streak` — Current streak length.

- **`condition.gte`** defines the threshold required to unlock the achievement.
- **`ip_reward`** specifies the amount of IP granted upon unlocking it.

**Localization:** `title_es` and `description_es` are optional. When provided, the Spanish UI displays these values.
Otherwise, it falls back to `title` and `description` (English).

This behavior is handled by the frontend's `pickLocalized(obj, field)` function. When the current locale is not `en`,
it attempts to read `obj[field + '_' + locale]` and falls back to `obj[field]` if the localized value is unavailable.

The backend exposes both localized and default fields in its API responses, including:

- `GET /api/gamification/achievements`
- The unlocked achievements list.

This ensures the frontend receives all the information required to display the correct language.

Once the entry has been added, reload the application. The achievement will appear in `#/achievements`, along with its progress.

If the application is set to Spanish, `title_es` and `description_es` will be displayed when available. Otherwise, the English values will be used.

### Remove an achievement

To remove an achievement, simply delete its entry from the JSON catalog.

**Important:** Achievements that have already been unlocked remain stored in the database. They are retained for informational
purposes and are not automatically deleted when their catalog entries are removed.

### Common pitfall: forgetting `_es`

If you add `title_es` and `description_es` to the JSON catalog but the application still displays English, check the
localization data flow across the following three components:

1. **API schemas:** `backend/api/schemas/gamification.py` must include `title_es` and `description_es` in both `AchievementWithProgress`
and `AchievementUnlocked`. These fields are already implemented, so make sure to preserve them if you refactor the schemas.

2. **Backend catalog:** `backend/core/gamification/achievements.py` must load the localized fields into the `Achievement`
dataclass and propagate them through `get_catalog_with_progress`.

3. **Frontend localization:** Verify that `AchievementsView.js` and `GamificationWidgets.js` use `pickLocalized(a, 'title')`
and `pickLocalized(a, 'description')` to retrieve the appropriate values. The latter also handles the *recent achievement* card.

If any of these three steps is missing, the localized fields may not reach the UI correctly.

---

## Challenges

The catalog is located at `backend/core/gamification/challenges.json`.

### Add a daily or weekly challenge

To create a new challenge, add an entry to either the `daily` or `weekly` array:

```json
{
  "id": "daily_write_800",
  "title": "Write 800 words",
  "title_es": "Escribe 800 palabras",
  "description": "Write at least 800 words today.",
  "description_es": "Escribe al menos 800 palabras hoy.",
  "goal": { "kind": "words_today", "gte": 800 },
  "difficulty": "hard",
  "ip_reward": 70
}
```

The following fields determine how the challenge behaves:

- **`goal.kind`** defines the metric tracked by the challenge. It must be one of:
  - `words_today` — Words written today.
  - `seconds_today` — Time spent writing today, in seconds.
  - `sessions_today` — Writing sessions completed today.
  - `words_this_week` — Words written this week.
  - `active_days_this_week` — Days with at least one writing session this week.
  - `sessions_this_week` — Writing sessions completed this week.

- **`difficulty`** is `easy`, `medium` or `hard`. This field is informational and does not directly affect the goal.

  Difficulty labels are localized through the `challenges.difficulty.<difficulty>` keys in `en.json` and `es.json`. If you introduce a new difficulty value (for example, `"insane"`), add the corresponding keys to both dictionaries. Otherwise, the UI will fall back to displaying the raw value.

- **`ip_reward`** specifies the amount of IP granted upon completion.

- **`title_es`** and **`description_es`** are optional localization fields, following the same rules as achievements. When provided, the Spanish UI displays these values. Otherwise, it falls back to the English `title` and `description`.

**Localization and database behavior**

Active challenges stored in the database only contain the English `title` and `description`, since these are the fields required by the evaluator.

Spanish translations are attached when generating API responses through `_enrich_challenge_with_i18n()` in `backend/api/routes/gamification.py`. This function looks up the challenge's `slug` in the catalog and adds `title_es` and `description_es`.

Completed challenges receive their `title_es` field through the same catalog lookup mechanism.

Once the entry has been added, reload the application. The challenge enters the rotation pool, where challenges are selected randomly while avoiding recent repeats.

### Change reroll costs

Reroll costs are configured in `backend/core/gamification/points.py`:

```python
REROLL_DAILY_COST = 50
REROLL_WEEKLY_COST = 150
```

- `REROLL_DAILY_COST` — IP required to reroll a daily challenge.
- `REROLL_WEEKLY_COST` — IP required to reroll a weekly challenge.

### Change streak rewards

Streak rewards are configured in the same file:

```python
STREAK_PER_DAY = 2
STREAK_MAX_REWARD = 200
```

- `STREAK_PER_DAY` — IP earned per day of the current streak.
- `STREAK_MAX_REWARD` — Maximum IP reward obtainable from a streak.

### Change project completion tiers

Project completion rewards are also defined in `backend/core/gamification/points.py`:

```python
PROJECT_COMPLETION_TIERS = [
    (250, 50),
    (500, 100),
    (1000, 250),
    (5000, 500),
    (float("inf"), 1000),
]
```

Each tuple follows this structure:

`(max_words_exclusive, ip_reward)`

The first value defines the exclusive upper word-count threshold, while the second specifies the IP reward.

The tiers determine the reward according to the project's final word count. The last tier, using `float("inf")`, acts as the upper limit for all remaining word counts.

### Common pitfall: forgetting `_es`

The localization process follows the same principles as achievements. If a new challenge appears in English even when the application is set to Spanish, check the following:

1. **Catalog:** Make sure `title_es` and `description_es` are defined in `challenges.json`.

2. **API schemas:** Verify that both `ActiveChallenge` and `CompletedChallenge` still include the `title_es` and `description_es` fields.

3. **Frontend localization:** Check that `ChallengesView.js` and `GamificationWidgets.js` use `pickLocalized(challenge, 'title')` and `pickLocalized(challenge, 'description')` to retrieve the appropriate translations.

---

## Toolkit taxonomies

The Writer's Toolkit uses small, hardcoded lists of categories, roles and types across its tabs. Examples include `Protagonist` for characters, `Magic` for rules and `World` for locations.

These taxonomies are defined in the frontend, with one array per tab. To introduce a new option:

1. Add it to the corresponding array, specifying its `value` and English label.
2. Add its Spanish translation to `frontend/src/i18n/en.json` and `frontend/src/i18n/es.json`, under the matching namespace.
3. Reload the application. The new option will appear in the relevant filters and create/edit modals.

The following table lists each taxonomy, its source file, array name and translation key prefix:

| Tab | File | Array | Key prefix |
|---|---|---|---|
| Characters | `frontend/src/views/toolkit/CharactersTab.js` | `ROLES` | `characters.role.*` |
| Relationships | `frontend/src/views/toolkit/RelationshipsTab.js` | `KINDS` | `relationships.kind.*` |
| Locations | `frontend/src/views/toolkit/LocationsTab.js` | `KINDS` | `locations.kind.*` |
| Plots | `frontend/src/views/toolkit/PlotsTab.js` | `STATUSES` | `plots.status.*` |
| Rules (category) | `frontend/src/views/toolkit/RulesTab.js` | `CATEGORIES` | `rules.category.*` |
| Rules (scope) | `frontend/src/views/toolkit/RulesTab.js` | `SCOPES` | `rules.scope.*` |
| Poetry | `frontend/src/views/toolkit/PoetryTab.js` | `SUB_TABS` | `poetry.subtab.*` |
| Ideas | `frontend/src/views/IdeasView.js` | `CATEGORIES` (with `CATEGORY_LABELS`) | `ideas.category.*` |
| Ideas (status) | `frontend/src/views/IdeasView.js` | `STATUSES` | `ideas.status.*` |

**Localization behavior**

Labels are defined as functions (`label: () => t('...')`) rather than static strings. This allows them to be evaluated again whenever the application language changes, without requiring a reload.

### Example: add a character role

Let's add a new character role called `catalyst`.

**1. Update `frontend/src/views/toolkit/CharactersTab.js`.**

Add the new role to both `ROLES` and `ROLE_LABELS`:

```js
const ROLES = [
  { value: 'protagonist', label: () => t('characters.role.protagonist') },
  // ...
  { value: 'catalyst', label: () => t('characters.role.catalyst') },
]

const ROLE_LABELS = {
  protagonist: () => t('characters.role.protagonist'),
  // ...
  catalyst: () => t('characters.role.catalyst'),
}
```

**2. Add the English translation to `frontend/src/i18n/en.json`:**

```json
"characters.role.catalyst": "Catalyst"
```

**3. Add the Spanish translation to `frontend/src/i18n/es.json`:**

```json
"characters.role.catalyst": "Catalizador"
```

**4. Reload the application.**

The new role will appear in the filter dropdown and in the Role selector of the "New character" modal.

**Important:** `value` is the identifier persisted in the database and sent to the API. It must remain stable and must never be translated. Only the `label` and its corresponding i18n key are user-facing.

### Example: add a rule category

In `frontend/src/views/toolkit/RulesTab.js`, categories are defined in `CATEGORIES`, while `CATEGORY_LABELS` provides their corresponding localized labels.

For example:

```js
const CATEGORIES = [
  { value: 'magic', label: () => t('rules.category.magic'), color: '#7f5e7a' },
  // ...
]

const CATEGORY_LABELS = {
  magic: () => t('rules.category.magic'),
  // ...
}
```

To introduce a new category called `myth`:

1. Add the following entry to `CATEGORIES`:

   ```js
   {
     value: 'myth',
     label: () => t('rules.category.myth'),
     color: '#4a6b7f'
   }
   ```

2. Add the corresponding entry to `CATEGORY_LABELS`:

   ```js
   myth: () => t('rules.category.myth')
   ```

3. Add the translation key to both dictionaries:

   | File | Key | Value |
   |---|---|---|
   | `en.json` | `rules.category.myth` | `Myth` |
   | `es.json` | `rules.category.myth` | `Mito` |

4. Reload the application.

The new category will appear in the filter dropdown, the "New rule" modal and the rule cards, all using the same color.

### Categories with colors

Categories in `RulesTab.js` also have a `color` property, which determines the background and text color of their badges.

You can use any valid hexadecimal color value.

The badge styling works as follows:

- **Background:** `color + '20'`, adding approximately 12% opacity.
- **Text:** The original color at full opacity.

For example, `#4a6b7f` produces a badge with a translucent background and text in the original color.

The `20` suffix is a hexadecimal alpha value and works with any `#rrggbb` color.

### A note on categories and DB migrations

Taxonomy `value`s are stored directly in the database. Examples include `characters.role` and `rules.category`.

**Renaming an existing `value` can break compatibility with previously stored records.**

For example, changing `protagonist` to `main_character` does not automatically update existing database entries. As a result, the UI may display the original raw value instead of its localized label.

If you need to rename a value, you have two options:

1. **Migrate existing records:** Update the affected database rows to use the new identifier.

   ```sql
   UPDATE characters
   SET role = 'new'
   WHERE role = 'old';
   ```

2. **Preserve the old value:** Keep the existing identifier and introduce the new one as an additional option for future records.

Deleting a `value` from its array is safe in terms of existing data: the UI falls back to displaying the raw string rather than deleting or modifying the stored records.

### Adding a new tab to the Toolkit

To introduce an entirely new tab, follow these steps:

**1. Create the tab component.**

Create `frontend/src/views/toolkit/MyTab.js` and export a function named `renderMyTab`:

```js
export async function renderMyTab(container, { projectUuid }) {
  // ...
}
```

The function must be asynchronous and follow the same signature used by the existing Toolkit tabs.

**2. Register the new tab in `frontend/src/views/ToolkitView.js`.**

Import `renderMyTab` and add an entry to the `TABS` array:

```js
const TABS = [
  // ...
  {
    id: 'my',
    label: () => t('toolkit.tab.my'),
    render: renderMyTab
  },
]
```

**3. Add the translation key to both dictionaries.**

Add `toolkit.tab.my` to `frontend/src/i18n/en.json` and `frontend/src/i18n/es.json`, providing the appropriate English and Spanish labels.

**4. Reload the application.**

The new tab will now appear in the Toolkit.

`ToolkitView` handles the active tab using `localStorage`, under the key `writecraft-toolkit-tab`, and passes `projectUuid` to the corresponding render function.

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