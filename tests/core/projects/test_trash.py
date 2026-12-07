"""Tests for trash/restore/detach/permanent_delete filesystem logic."""

from __future__ import annotations

import json

import pytest

from backend.core.projects import project as project_mod
from backend.core.projects import trash as trash_mod


@pytest.fixture
def projects_root(monkeypatch, tmp_path):
    root = tmp_path / "projects"
    root.mkdir()
    monkeypatch.setenv("WRITECRAFT_PROJECTS_ROOT", str(root))
    return root


def test_move_to_trash(projects_root):
    p = project_mod.create_project(name="X", type="narrative")

    entry = trash_mod.move_to_trash(p.uuid)
    assert entry.uuid == p.uuid
    assert not (projects_root / p.uuid).exists()
    trashed = projects_root / ".trash" / p.uuid
    assert trashed.is_dir()
    assert (trashed / trash_mod.TRASH_META_FILENAME).is_file()
    meta = json.loads((trashed / trash_mod.TRASH_META_FILENAME).read_text())
    assert meta["uuid"] == p.uuid


def test_move_to_trash_missing_project(projects_root):
    with pytest.raises(FileNotFoundError):
        trash_mod.move_to_trash("does-not-exist")


def test_move_to_trash_collision(projects_root):
    p = project_mod.create_project(name="X", type="narrative")
    (projects_root / ".trash" / p.uuid).mkdir(parents=True)
    with pytest.raises(FileExistsError):
        trash_mod.move_to_trash(p.uuid)


def test_list_trash_empty(projects_root):
    assert trash_mod.list_trash() == []


def test_list_trash(projects_root):
    p1 = project_mod.create_project(name="A", type="narrative")
    p2 = project_mod.create_project(name="B", type="narrative")
    trash_mod.move_to_trash(p1.uuid)
    trash_mod.move_to_trash(p2.uuid)
    entries = trash_mod.list_trash()
    assert {e.uuid for e in entries} == {p1.uuid, p2.uuid}


def test_restore_from_trash(projects_root):
    p = project_mod.create_project(name="X", type="narrative")
    trash_mod.move_to_trash(p.uuid)
    restored = trash_mod.restore_from_trash(p.uuid)
    assert restored == projects_root / p.uuid
    assert (restored / "project.json").is_file()
    assert not (projects_root / ".trash" / p.uuid).exists()
    assert not (restored / trash_mod.TRASH_META_FILENAME).exists()


def test_restore_not_in_trash(projects_root):
    with pytest.raises(FileNotFoundError):
        trash_mod.restore_from_trash("nope")


def test_restore_collision(projects_root):
    p = project_mod.create_project(name="X", type="narrative")
    trash_mod.move_to_trash(p.uuid)
    (projects_root / p.uuid).mkdir()
    with pytest.raises(FileExistsError):
        trash_mod.restore_from_trash(p.uuid)


def test_detach(projects_root):
    p = project_mod.create_project(name="X", type="narrative")
    dest = trash_mod.detach(p.uuid)
    assert dest == projects_root / "detached" / p.uuid
    assert (dest / "project.json").is_file()
    assert (dest / trash_mod.DETACH_META_FILENAME).is_file()
    assert not (projects_root / p.uuid).exists()


def test_detached_projects_not_in_list(projects_root):
    p = project_mod.create_project(name="X", type="narrative")
    trash_mod.detach(p.uuid)
    assert project_mod.list_projects() == []


def test_trashed_projects_not_in_list(projects_root):
    p = project_mod.create_project(name="X", type="narrative")
    trash_mod.move_to_trash(p.uuid)
    assert project_mod.list_projects() == []


def test_permanent_delete(projects_root):
    p = project_mod.create_project(name="X", type="narrative")
    trash_mod.move_to_trash(p.uuid)
    assert (projects_root / ".trash" / p.uuid).is_dir()

    trash_mod.permanent_delete(p.uuid)
    assert not (projects_root / ".trash" / p.uuid).exists()


def test_permanent_delete_requires_trashed(projects_root):
    p = project_mod.create_project(name="X", type="narrative")
    with pytest.raises(FileNotFoundError):
        trash_mod.permanent_delete(p.uuid)