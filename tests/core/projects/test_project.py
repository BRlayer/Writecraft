"""Tests for project creation, reading and discovery."""

from __future__ import annotations

import pytest

from backend.core.projects import project
from backend.storage.project_manifest import ProjectManifest, manifest_path


@pytest.fixture
def projects_root(monkeypatch, tmp_path):
    """Isolate each test: projects root lives under tmp_path and is pre-created.

    The root is created explicitly here so tests don't depend on option C's
    behavior (which is covered in test_paths.py). Tests exercise project
    creation, not path bootstrapping.
    """
    root = tmp_path / "projects"
    root.mkdir(parents=True, exist_ok=True)
    monkeypatch.setenv("WRITECRAFT_PROJECTS_ROOT", str(root))
    return root


def test_create_project_minimal(projects_root):
    p = project.create_project(name="My Novel", type="narrative")
    assert p.dir.is_dir()
    assert p.is_valid
    assert p.manifest is not None
    assert p.manifest.name == "My Novel"
    assert p.manifest.type == "narrative"
    assert p.manifest.status == "active"
    assert p.manifest.id == p.uuid


def test_create_project_creates_standard_folders(projects_root):
    p = project.create_project(name="Doc", type="essay")
    for sub in project.STANDARD_SUBFOLDERS:
        assert (p.dir / sub).is_dir(), f"missing {sub}"
    for sub in project.WRITECRAFT_SUBFOLDERS:
        assert (p.dir / ".writecraft" / sub).is_dir(), f"missing .writecraft/{sub}"


def test_create_project_writes_manifest(projects_root):
    p = project.create_project(name="X", type="poetry")
    mp = manifest_path(p.dir)
    assert mp.is_file()
    loaded = ProjectManifest.model_validate_json(mp.read_text())
    assert loaded.name == "X"
    assert loaded.type == "poetry"


def test_create_project_rejects_empty_name(projects_root):
    with pytest.raises(ValueError):
        project.create_project(name="   ", type="narrative")


def test_create_project_rejects_unknown_type(projects_root):
    with pytest.raises(ValueError):
        project.create_project(name="X", type="cooking")


def test_create_project_with_metadata(projects_root):
    p = project.create_project(
        name="X",
        type="narrative",
        template="narrative/novel",
        description="A story",
        objective="Finish it",
        settings={"word_goal": 1000},
    )
    assert p.manifest.template == "narrative/novel"
    assert p.manifest.description == "A story"
    assert p.manifest.objective == "Finish it"
    assert p.manifest.settings == {"word_goal": 1000}


def test_create_project_generates_unique_uuids(projects_root):
    a = project.create_project(name="A", type="narrative")
    b = project.create_project(name="B", type="narrative")
    assert a.uuid != b.uuid


def test_read_project_valid(projects_root):
    created = project.create_project(name="X", type="narrative")
    read = project.read_project(created.dir)
    assert read.is_valid
    assert read.manifest.id == created.manifest.id


def test_read_project_missing_manifest(projects_root):
    d = projects_root / "orphan-uuid"
    d.mkdir(parents=True, exist_ok=True)
    p = project.read_project(d)
    assert not p.is_valid
    assert p.manifest is None
    assert p.error is not None
    assert "Missing" in p.error


def test_read_project_invalid_manifest(projects_root):
    d = projects_root / "bad-uuid"
    d.mkdir(parents=True, exist_ok=True)
    (d / "project.json").write_text("not json", encoding="utf-8")
    p = project.read_project(d)
    assert not p.is_valid
    assert p.manifest is None
    assert p.error is not None
    assert "Invalid" in p.error


def test_read_project_missing_directory(projects_root, tmp_path):
    with pytest.raises(FileNotFoundError):
        project.read_project(tmp_path / "does-not-exist")


def test_list_projects_empty(projects_root):
    assert project.list_projects() == []


def test_list_projects_discovers_all(projects_root):
    a = project.create_project(name="A", type="narrative")
    b = project.create_project(name="B", type="poetry")
    c = project.create_project(name="C", type="essay")
    listed = project.list_projects()
    uuids = {p.uuid for p in listed}
    assert uuids == {a.uuid, b.uuid, c.uuid}


def test_list_projects_includes_invalid(projects_root):
    project.create_project(name="Valid", type="narrative")
    bad = projects_root / "bad"
    bad.mkdir()
    (bad / "project.json").write_text("{}", encoding="utf-8")

    listed = project.list_projects()
    assert len(listed) == 2
    invalid = [p for p in listed if not p.is_valid]
    assert len(invalid) == 1
    assert invalid[0].error is not None


def test_list_projects_ignores_files(projects_root):
    project.create_project(name="A", type="narrative")
    (projects_root / "stray.txt").write_text("x", encoding="utf-8")
    listed = project.list_projects()
    assert len(listed) == 1


def test_save_manifest_updates_timestamp(projects_root):
    p = project.create_project(name="X", type="narrative")
    original_updated = p.manifest.updated_at

    p.manifest.name = "Renamed"
    saved = project.save_manifest(p, p.manifest)

    assert saved.manifest.name == "Renamed"
    assert saved.manifest.updated_at != original_updated

    reloaded = project.read_project(p.dir)
    assert reloaded.manifest.name == "Renamed"

def test_create_project_rejects_nonexistent_external_root(monkeypatch, tmp_path):
    """Option C: an env-set root outside data/ that doesn't exist must raise."""
    external = tmp_path / "external-projects"
    monkeypatch.setenv("WRITECRAFT_PROJECTS_ROOT", str(external))
    with pytest.raises(RuntimeError):
        project.create_project(name="X", type="narrative")