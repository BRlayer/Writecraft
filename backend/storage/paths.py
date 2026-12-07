"""Portable path resolution for Writecraft.

Paths must work on Linux, Windows and macOS. All filesystem code goes through
this module so a future pre-release migration to per-OS data dirs is a one-file
change, not a refactor across the codebase.

Resolution order for the projects root:
  1. WRITECRAFT_PROJECTS_ROOT environment variable (dev, tests, advanced users).
  2. Beta default: <repo>/data/projects/ (ignored by git).
  3. Pre-release per-OS default (Linux XDG, Windows LOCALAPPDATA, macOS
     Application Support). Not active yet; wired here so activation is a
     single constant flip.
"""

from __future__ import annotations

import os
import sys
from pathlib import Path

# When False (Etapa 1 beta), the default is <repo>/data/projects/ regardless
# of OS. Flip to True in pre-release to use per-OS data directories.
USE_PER_OS_DEFAULT = False

# Repo root: this file lives at <repo>/backend/storage/paths.py, so two parents up.
_REPO_ROOT = Path(__file__).resolve().parents[2]

_APP_NAME = "Writecraft"
_APP_NAME_LINUX = "writecraft"


def _per_os_data_root() -> Path:
    """Pre-release default for the app data directory, per OS."""
    if sys.platform == "win32":
        local_appdata = os.environ.get("LOCALAPPDATA")
        if local_appdata:
            return Path(local_appdata) / _APP_NAME
        # Fallback if LOCALAPPDATA is somehow unset.
        return Path.home() / "AppData" / "Local" / _APP_NAME

    if sys.platform == "darwin":
        return Path.home() / "Library" / "Application Support" / _APP_NAME

    # Linux / other POSIX: XDG Base Directory spec.
    xdg_data_home = os.environ.get("XDG_DATA_HOME")
    if xdg_data_home:
        return Path(xdg_data_home) / _APP_NAME_LINUX
    return Path.home() / ".local" / "share" / _APP_NAME_LINUX


def _beta_data_root() -> Path:
    """Etapa 1 beta default: inside the repo, ignored by git."""
    return _REPO_ROOT / "data"


def get_data_root() -> Path:
    """Return the app data directory (contains projects/, backups/, cache/, ...)."""
    if USE_PER_OS_DEFAULT:
        return _per_os_data_root()
    return _beta_data_root()


def get_projects_root() -> Path:
    """Return the projects root.

    Resolution:
      1. WRITECRAFT_PROJECTS_ROOT env var, if set.
      2. <data_root>/projects/
    """
    env = os.environ.get("WRITECRAFT_PROJECTS_ROOT")
    if env:
        return Path(env).expanduser().resolve()
    return get_data_root() / "projects"


def ensure_projects_root() -> Path:
    """Return the projects root, creating it if needed (option C).

    Beta (inside repo data/): create silently.
    Pre-release (per-OS path): create only if it's inside the data root; if the
    configured env var points outside, raise so a misconfiguration is visible.
    """
    root = get_projects_root()
    env_set = bool(os.environ.get("WRITECRAFT_PROJECTS_ROOT"))

    if root.exists():
        return root

    if not env_set or _is_inside(root, get_data_root()):
        root.mkdir(parents=True, exist_ok=True)
        return root

    raise RuntimeError(
        f"Projects root does not exist and is outside the data directory: {root}. "
        f"Create it manually or unset WRITECRAFT_PROJECTS_ROOT."
    )


def _is_inside(child: Path, parent: Path) -> bool:
    """True if child is inside parent (after resolving both)."""
    try:
        child.resolve().relative_to(parent.resolve())
        return True
    except ValueError:
        return False


def project_dir(project_uuid: str) -> Path:
    """Absolute path to a project directory by UUID."""
    return get_projects_root() / project_uuid


# Windows reserved names (case-insensitive, with or without extension).
_WINDOWS_RESERVED = {
    "CON", "PRN", "AUX", "NUL",
    *(f"COM{i}" for i in range(1, 10)),
    *(f"LPT{i}" for i in range(1, 10)),
}

# Characters illegal on Windows filenames. Linux only forbids '/' and NUL, but
# we sanitize for the strictest target from day one.
_WINDOWS_ILLEGAL = set('<>:"/\\|?*')


def sanitize_filename(name: str, *, max_length: int = 200) -> str:
    """Return a filename safe on Linux and Windows.

    - Strips path separators and Windows-illegal characters.
    - Rejects Windows reserved device names (CON, PRN, ...).
    - Collapses whitespace, trims leading/trailing dots and spaces.
    - Rejects names with no alphanumeric character after sanitization
      (e.g. "///", "???" would otherwise become "___").
    - Caps length to leave room for extensions and suffixes.

    Raises ValueError if the result is empty or has no alphanumeric char.
    """
    cleaned_chars = []
    for ch in name:
        if ch in _WINDOWS_ILLEGAL or ord(ch) < 0x20:
            cleaned_chars.append("_")
        else:
            cleaned_chars.append(ch)

    cleaned = "".join(cleaned_chars)
    cleaned = " ".join(cleaned.split())
    cleaned = cleaned.strip(" .")

    if not cleaned:
        raise ValueError(f"Filename is empty after sanitization: {name!r}")

    # Reject names that are only separators/underscores (no alphanumeric char).
    if not any(ch.isalnum() for ch in cleaned):
        raise ValueError(
            f"Filename has no alphanumeric character after sanitization: {name!r}"
        )

    # Windows reserved names: check stem (before first dot), case-insensitive.
    stem = cleaned.split(".", 1)[0].upper()
    if stem in _WINDOWS_RESERVED:
        cleaned = f"_{cleaned}"

    if len(cleaned) > max_length:
        cleaned = cleaned[:max_length].rstrip(" .")

    return cleaned