# Writecraft

> A local-first writing environment for organizing, drafting and tracking creative projects.

Writecraft is a desktop-oriented web app that runs entirely on your machine. Your projects live as plain Markdown files and JSON sidecars in a folder you control. No accounts, no cloud, no AI — just you and your writing.

This README covers installation and first-run for the **public beta**.

---

## Table of contents

- [Features](#features)
- [What you need](#what-you-need)
- [Install on Linux (Ubuntu / Debian)](#install-on-linux-ubuntu--debian--parrot)
- [Install on Linux (Fedora / RHEL-based)](#install-on-linux-fedora--rhel-based)
- [Install on Windows](#install-on-windows)
- [Run](#run)
- [Updating](#updating)
- [Where your data lives](#where-your-data-lives)
- [Configuration](#configuration)
- [Customization](#customization)
- [Troubleshooting](#troubleshooting)
- [Project structure](#project-structure)
- [Development](#development)
- [Contributing](#contributing)
- [License](#license)

---

## Features

### Writing

- **Projects:** organize writing into projects with their own folder structure and manifest.
- **Templates:** start from a template (novel, short story, poetry collection, article, academic paper, journal, or empty).
- **Rich editor:** 10 formats (bold, italic, strikethrough, H1–H3, lists, quotes, separators, links, inline code, code blocks) plus text alignment and font size, persisted in Markdown.
- **Autosave:** manual save + safety save every 30s + recovery files for crash protection.
- **Conflict detection:** if the file changed on disk, Writecraft asks before overwriting.
- **Focus mode:** hides side panels, centers the text, optional word counter, 3 reading widths.
- **Spanish spellcheck:** built-in browser spellchecker with a toggle in Settings → Editor.
- **Export:** `.md`, `.html` (Google Docs), `.zip` (with `.md` + `.html`).

### Organization

- **Dashboard:** today's words, streak, personal record, all-time words, weekly chart, recent documents, active projects.
- **Progress:** detailed stats with weekly, monthly and yearly charts, plus averages and records.
- **Idea Vault:** capture ideas, phrases, fragments and concepts. Categorize, tag, filter, and convert any idea into a document inside a project.
- **Writer's Toolkit → Characters:** manage characters with role, description, age, appearance, motivation, background and notes.
- **Writer's Toolkit → Relationships:** define relationships between characters (family, friend, enemy, romantic, mentor, rival, other) and see them in an interactive map with directional arrows.
- **Writer's Toolkit → Text analysis:** live word/character counts, lexical diversity, repeated words, adverbs (`-mente`), and longest sentences in the editor's inspector.
- **Adverb highlighting:** highlight adverbs ending in `-mente` in the editor, with a toggle and a clear button.

### Progress and motivation

- **Gamification (configurable):** Ink Points, achievements (20), daily/weekly challenges, streaks, daily/weekly goals, in-app notifications.
- **Achievements page:** all achievements grouped by category with progress and unlock state.
- **Challenges page:** active daily/weekly challenges with progress, reroll, and completed history.
- **Desktop notifications:** optional reminder if you haven't reached your daily goal.
- **Ink Points economy:** earn IP by reaching goals, completing challenges, unlocking achievements, maintaining streaks, and finishing projects. Spend IP to reroll challenges or recover a broken streak.

### Customization and settings

- **Settings → Appearance:** themes (Paper, Ivory, Sage, Midnight), accent colors (5), and live preview.
- **Settings → Editor:** save mode, reading width, spellcheck toggle.
- **Settings → Writer's Toolkit:** analysis toggles (repetitions, stopwords, thresholds) and adverb highlight.
- **Settings → Gamification:** toggles for every gamification component, daily/weekly goal values, desktop notifications.
- **Settings → Danger Zone:** reset gamification progress (keeps projects) and factory reset (deletes everything).

### Data and portability

- **Local-first:** plain `.md` files, JSON sidecars, a rebuildable SQLite index. Portable across machines.
- **Folders:** create, rename and delete folders inside a project. Documents can live in any folder.
- **Safe deletion:** projects and documents go to a trash folder, recoverable manually.
- **Multi-device ready:** copy the `data/` folder to another machine and open it there — paths are relative and the index rebuilds itself.

---

## What you need

| Requirement | Version | Notes |
|---|---|---|
| **Python** | 3.13.x | Managed by `uv`; you don't need a system Python 3.13. |
| **uv** | latest | Fast Python package manager. Installs Python 3.13 for you. |
| **Node.js** | 20 LTS or 22 | Only needed to build the frontend. |
| **npm** | 10+ | Comes with Node. |
| **Git** | any | To clone the repo. |

---

## Install on Linux (Ubuntu / Debian / Parrot)

These instructions work on Ubuntu 22.04+, Debian 12+, and Parrot OS (all Debian-based).

### Quick install (script)

From a terminal:

```bash
curl -fsSL https://raw.githubusercontent.com/BRlayer/Writecraft/main/scripts/install.sh | bash
```

Or, from a cloned repo:

```bash
bash scripts/install.sh
```

The script checks prerequisites, installs `uv` if missing, clones or updates the repo (into `~/Writecraft` by default), installs Python 3.13 + backend deps, installs and builds the frontend, and creates a `Writecraft` launcher in your application menu.

### Manual install

```bash
# 1. System prerequisites
sudo apt update
sudo apt install -y curl git build-essential

# 2. Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# 3. uv
curl -LsSf https://astral.sh/uv/install.sh | sh
source $HOME/.local/bin/env

# 4. Clone
git clone https://github.com/BRlayer/Writecraft.git
cd Writecraft

# 5. Backend
uv python install 3.13
uv sync

# 6. Frontend
cd frontend
npm install
npm run build
cd ..
```

### Run

```bash
uv run uvicorn main:app --host 127.0.0.1 --port 8000
```

Open <http://127.0.0.1:8000/>.

---

## Install on Linux (Fedora / RHEL-based)

Works on Fedora 40+, RHEL 9+, CentOS Stream 9+, Rocky Linux 9, AlmaLinux 9.

### Quick install (script)

```bash
curl -fsSL https://raw.githubusercontent.com/BRlayer/Writecraft/main/scripts/install.sh | bash
```

The script detects dnf automatically and does the same as the Debian/Ubuntu version.

### Manual install

#### 1. System prerequisites
```bash
sudo dnf install -y curl git gcc make
```
#### 2. Node.js 20 (Fedora 40+ ships it in the official repos)
```bash
sudo dnf install -y nodejs npm
```
#### 3. uv
```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
source $HOME/.local/bin/env
```
#### 4. Clone and install
```bash
git clone https://github.com/BRlayer/Writecraft.git
cd Writecraft
uv python install 3.13
uv sync
cd frontend
npm install
npm run build
cd ..
```
#### 5. Run
```bash
uv run uvicorn main:app --host 127.0.0.1 --port 8000
```

> SELinux: Writecraft binds to 127.0.0.1:8000, so no SELinux policy is needed for local use. If you expose it on 0.0.0.0, you may need sudo semanage port -a -t http_port_t -p tcp 8000 (package policycoreutils-python-utils).
---

## Install on Windows

Two options. **WSL2 is recommended** because Writecraft's dev flow uses bash, `uv`, and `npm` commands that are smoother under Linux.

### Option A — Windows with WSL2 (recommended)

1. Open **PowerShell as Administrator** and run:

   ```powershell
   wsl --install -d Ubuntu
   ```

   Restart your PC, then open Ubuntu and create a UNIX username/password.

2. Inside Ubuntu, install prerequisites:

   ```bash
   sudo apt update
   sudo apt install -y curl git build-essential
   curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
   sudo apt install -y nodejs
   ```

3. Install `uv` and clone:

   ```bash
   curl -LsSf https://astral.sh/uv/install.sh | sh
   source $HOME/.local/bin/env
   git clone https://github.com/BRlayer/Writecraft.git
   cd Writecraft
   uv python install 3.13
   uv sync
   cd frontend
   npm install
   npm run build
   cd ..
   ```

4. Run:

   ```bash
   uv run uvicorn main:app --host 127.0.0.1 --port 8000
   ```

   Open <http://127.0.0.1:8000/> in your Windows browser.

> **Files location:** they live inside WSL2 (`~/Writecraft`). To access from Windows Explorer, use `\\wsl$\Ubuntu\home\<user>\Writecraft`.

### Option B — Windows native (no WSL)

Windows native works but is less tested. Only choose this if you can't use WSL2.

1. Install **Python 3.13** from <https://www.python.org/downloads/windows/>. **Check "Add python.exe to PATH"**.
2. Install **Node.js 20 LTS** from <https://nodejs.org/>.
3. Install **Git for Windows** from <https://git-scm.com/download/win>.
4. Install **uv** in PowerShell:

   ```powershell
   powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
   ```

5. Clone and install:

   ```powershell
   cd $HOME
   git clone https://github.com/BRlayer/Writecraft.git
   cd Writecraft
   uv python install 3.13
   uv sync
   cd frontend
   npm install
   npm run build
   cd ..
   ```

6. Run:

   ```powershell
   uv run uvicorn main:app --host 127.0.0.1 --port 8000
   ```

> **Windows native caveats:** keep the repo under `C:\Users\<you>\Writecraft` (no spaces). Long paths (260 char limit) can be an issue; enable them with `reg add "HKLM\SYSTEM\CurrentControlSet\Control\FileSystem" /v LongPathsEnabled /t REG_DWORD /d 1 /f` (admin).

### Quick install script (Windows native)

From PowerShell:

```powershell
irm https://raw.githubusercontent.com/BRlayer/Writecraft/main/scripts/install.ps1 | iex
```

The script does the same steps as above and creates a `Writecraft` shortcut on your Desktop.

---

## Run

### Production mode

```bash
uv run uvicorn main:app --host 127.0.0.1 --port 8000
```

Open <http://127.0.0.1:8000/>. Stop with `Ctrl+C`.

> ⚠️ **If the page loads without styles**, `frontend/dist/` is missing or stale. Run `cd frontend && npm run build` and reload.

### Development mode (hot reload)

Two terminals:

**Terminal A — backend:**

```bash
uv run uvicorn main:app --reload
```

**Terminal B — frontend:**

```bash
cd frontend
npm run dev
```

Open <http://127.0.0.1:5173/>. Vite proxies `/api` to the backend on port 8000.

> **Do not open `:8000` in development mode** — it serves source files without Vite, so CSS/JS won't load. Use `:5173`.

---

## Updating

Writecraft is distributed as source code. To update to the latest version:

```bash
cd ~/Writecraft            # or wherever you cloned the repo
git pull                   # fetch the latest changes
uv sync                    # update Python dependencies
cd frontend
npm install                # update frontend dependencies
npm run build              # rebuild the frontend
cd ..
```

Then restart the server (Ctrl+C and uv run uvicorn main:app ... again).
Before updating

Back up your data/ folder. Migrations run automatically on startup and are non-destructive, but a backup is cheap insurance:
bash

```bash
tar czf writecraft-backup-$(date +%F).tar.gz data/
```

What happens to your data

> Projects and documents are untouched. They live in data/projects/ and are never modified by updates.

> The SQLite index (data/writecraft.db) is migrated automatically. New columns/tables are added; existing rows are preserved.

> Gamification, sessions and stats live in the database and are migrated with it.

> Local preferences (theme, sidebar state, focus mode) live in your browser's localStorage and are not affected by updates.

If something goes wrong

If the app doesn't start after an update:

> Check the terminal for migration errors.

> Restore the backup: tar xzf writecraft-backup-YYYY-MM-DD.tar.gz (overwrites data/).

> If only the index is broken, delete data/writecraft.db and restart — it rebuilds from your files.

Staying on a stable version

If you don't want every change, pin to a release tag:

```bash
git fetch --tags
git checkout v0.2.0       # replace with the desired tag
uv sync
cd frontend && npm install && npm run build && cd ..
```

To go back to the latest development version: 
```bash
git checkout main && git pull.
```

### Development updates (if you're coding)

If you're running in development mode (npm run dev), you only need:

```bash
git pull
uv sync                    # if pyproject.toml changed
cd frontend && npm install && cd ..   # if package.json changed
```

Vite hot-reloads the frontend automatically. Restart uvicorn if backend files changed (though --reload usually handles it).

---

## Where your data lives

Everything is under `data/` in the repository root (beta).

```
data/
├── writecraft.db              # SQLite index (rebuildable from files)
└── projects/
    └── <project-uuid>/
        ├── project.json       # Project manifest
        ├── Documents/
        ├── Notes/
        ├── Characters/
        ├── Settings/
        ├── Timeline/
        ├── Resources/
        └── .writecraft/
            ├── versions/      # Saved versions per document
            ├── trash/         # Deleted documents (recoverable)
            └── recovery/      # Crash recovery files
```

**Your content is always plain `.md` files.** Open them in any editor, back them up, version them with Git. The SQLite DB is only an index — delete it and the app rebuilds it from the files.

### Backups

Automatic backups are not implemented yet (see `docs/decisions/ADR-001-backup-and-recovery.md`). **Back up `data/` yourself** before upgrading:

```bash
tar czf writecraft-backup-$(date +%F).tar.gz data/
```

---

## Configuration

Most settings are in the app's **Settings** page (Appearance, Editor, Storage, Gamification, Danger Zone). UI preferences are stored in your browser's `localStorage`; gamification settings are stored in the database.

Environment variables:

| Variable | Default | Purpose |
|---|---|---|
| `WRITECRAFT_PROJECTS_ROOT` | `<repo>/data/projects` | Where projects live. |
| `WRITECRAFT_DB_PATH` | `<repo>/data/writecraft.db` | SQLite index path. |

---

## Customization

Writecraft is designed to be forked and modified. See **[GUIDES.md](GUIDES.md)** for:

- Adding or editing project templates.
- Adding themes and accent colors.
- Changing typography and design tokens.
- Adding achievements and challenges.
- Changing project folder structure.
- Extending the editor (serializer/loader).
- Changing gamification rules.
- Running tests and contributing.

---

## Troubleshooting

### `uv: command not found`

Reload your shell:

```bash
source $HOME/.local/bin/env
```

Or restart the terminal.

### Port 8000 already in use

Use a different port:

```bash
uv run uvicorn main:app --port 8001
```

### Page loads without styles

You're in production mode without a build. Run:

```bash
cd frontend
npm run build
cd ..
```

Then restart `uvicorn`.

### "Could not load stats" or empty dashboard

The index may be out of sync:

```bash
curl -X POST http://127.0.0.1:8000/api/projects/reindex
```

Or restart the server (it rebuilds stale sessions on startup).

### I deleted `data/writecraft.db` by accident

No problem. Restart the server. The DB is rebuilt from `project.json` files and sidecars. You may lose session history, stats and gamification progress, but your documents are intact.

### Fonts look wrong

The app uses **Literata** (editor) and **Inter** (UI), self-hosted in `frontend/assets/fonts/`. If missing, the app falls back to system fonts. Make sure that folder exists after cloning.

### Desktop notifications don't appear

- Check that the toggle is on in Settings → Gamification → Desktop notifications.
- Check that your browser has granted notification permission (site settings).
- Writecraft only sends **one reminder per day**, and only if you haven't reached your daily goal.

### WSL2: can't open the app from my phone or another device on the LAN

By default, WSL2 only exposes `localhost`. To expose it:

1. Find your Windows LAN IP: `ipconfig` (PowerShell), look for "IPv4 Address".
2. Run uvicorn on `0.0.0.0`:
   ```bash
   uv run uvicorn main:app --host 0.0.0.0 --port 8000
   ```
3. Create a Windows port proxy (admin PowerShell):
   ```powershell
   netsh interface portproxy add v4tov4 listenport=8000 listenaddress=0.0.0.0 connectport=8000 connectaddress=localhost
   ```
4. Open the firewall:
   ```powershell
   New-NetFirewallRule -DisplayName "Writecraft" -Direction Inbound -LocalPort 8000 -Protocol TCP -Action Allow
   ```
5. From the other device: `http://<windows-lan-ip>:8000/`.

> Only do this on a trusted network. Writecraft has **no authentication**.

---

## Project structure

```
Writecraft/
├── main.py                      # FastAPI entry point
├── pyproject.toml               # Python deps and config
├── uv.lock
│
├── backend/
│   ├── api/                     # Routers, schemas, dependencies
│   ├── core/                    # Business logic (projects, sessions, gamification, admin)
│   ├── database/                # SQLite connection, migrations, repositories
│   ├── services/                # Indexing, recovery
│   └── storage/                 # Filesystem, Markdown, sidecars, paths
│
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── css/                     # Tokens, base, layout
│   ├── assets/                  # Fonts, icons
│   └── src/
│       ├── api/                 # Fetch wrapper
│       ├── components/          # Sidebar, Explorer, Modal, Toasts, widgets...
│       ├── editor/              # Tiptap setup, toolbar, serializer, loader
│       ├── router/              # Hash router
│       ├── services/            # dailyReminder
│       └── views/               # Dashboard, Progress, Editor, Trash, Settings, Achievements, Challenges
│
├── templates/                   # Project templates
├── scripts/                     # install.sh, install.ps1
├── tests/                       # pytest suite
├── docs/
│   ├── decisions/               # ADRs
│   ├── design/                  # Design system
│   └── spikes/                  # Research spikes
│
├── data/                        # Your projects and DB (git-ignored)
├── GUIDES.md                    # Customization guide
└── LICENSE
```

---

## Development

See **Run → Development mode** above. Use `npm run dev` on port 5173 for hot reload.

### Tests

```bash
uv run pytest -v
uv run ruff check .
```

The suite has ~300 tests covering storage, indexing, API, sessions, stats, gamification.

### Build for production

```bash
cd frontend
npm run build
```

`frontend/dist/` is served by the backend. Restart `uvicorn` after building.

---

## Contributing

- Fork the repo and create a feature branch.
- Run the tests before submitting: `uv run pytest -v && uv run ruff check .`.
- For new features, add tests. For new endpoints, update `GUIDES.md`.
- Keep the code modular (see `GUIDES.md` for the architecture).
- Open a PR with a clear description.

---

## License

MIT. See [LICENSE](LICENSE).