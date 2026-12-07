"""Tests for portable path resolution and filename sanitization."""

from __future__ import annotations

from pathlib import Path

import pytest

from backend.storage import paths


def test_projects_root_env_override(monkeypatch, tmp_path):
    custom = tmp_path / "custom-projects"
    monkeypatch.setenv("WRITECRAFT_PROJECTS_ROOT", str(custom))
    assert paths.get_projects_root() == custom.resolve()


def test_projects_root_beta_default(monkeypatch):
    monkeypatch.delenv("WRITECRAFT_PROJECTS_ROOT", raising=False)
    root = paths.get_projects_root()
    # Beta default lives under the repo's data/ directory.
    assert root.name == "projects"
    assert root.parent.name == "data"


def test_ensure_projects_root_creates_beta_default(monkeypatch, tmp_path):
    custom = tmp_path / "inside-data" / "projects"
    monkeypatch.setenv("WRITECRAFT_PROJECTS_ROOT", str(custom))
    # Outside data root and env-set: option C should raise.
    with pytest.raises(RuntimeError):
        paths.ensure_projects_root()


def test_ensure_projects_root_creates_when_inside_data(monkeypatch, tmp_path):
    data_root = tmp_path / "data"
    monkeypatch.setattr(paths, "get_data_root", lambda: data_root)
    target = data_root / "projects"
    monkeypatch.setenv("WRITECRAFT_PROJECTS_ROOT", str(target))

    result = paths.ensure_projects_root()
    assert result == target.resolve()
    assert target.exists()


def test_ensure_projects_root_existing_returns_as_is(monkeypatch, tmp_path):
    existing = tmp_path / "projects"
    existing.mkdir()
    monkeypatch.setenv("WRITECRAFT_PROJECTS_ROOT", str(existing))
    assert paths.ensure_projects_root() == existing.resolve()


def test_project_dir_uses_projects_root(monkeypatch, tmp_path):
    custom = tmp_path / "projects"
    monkeypatch.setenv("WRITECRAFT_PROJECTS_ROOT", str(custom))
    assert paths.project_dir("abc-123") == custom.resolve() / "abc-123"


@pytest.mark.parametrize(
    "raw, expected",
    [
        ("Chapter 01", "Chapter 01"),
        ("Chapter/01", "Chapter_01"),
        ("Chapter:01", "Chapter_01"),
        ("Chapter*01?", "Chapter_01_"),
        ("  spaces  ", "spaces"),
        ("...dots...", "dots"),
        ("normal.md", "normal.md"),
    ],
)
def test_sanitize_filename_basic(raw, expected):
    assert paths.sanitize_filename(raw) == expected


@pytest.mark.parametrize(
    "raw",
    ["CON", "con", "PRN", "aux", "NUL", "COM1", "lpt9", "CON.txt"],
)
def test_sanitize_filename_windows_reserved(raw):
    result = paths.sanitize_filename(raw)
    # The result must not be a Windows reserved name itself.
    assert result.upper().split(".", 1)[0] not in paths._WINDOWS_RESERVED
    # And it must start with '_' (the escape prefix we add).
    assert result.startswith("_")


def test_sanitize_filename_rejects_empty():
    with pytest.raises(ValueError):
        paths.sanitize_filename("   ")
    with pytest.raises(ValueError):
        paths.sanitize_filename("///")


def test_sanitize_filename_caps_length():
    long_name = "a" * 500
    result = paths.sanitize_filename(long_name, max_length=200)
    assert len(result) == 200


def test_is_inside():
    base = Path("/tmp/data")
    assert paths._is_inside(Path("/tmp/data/projects"), base)
    assert not paths._is_inside(Path("/tmp/other"), base)