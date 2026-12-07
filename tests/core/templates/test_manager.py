"""Tests for template discovery and application."""

from __future__ import annotations

import pytest

from backend.core.projects import project as project_mod
from backend.core.templates import manager


@pytest.fixture
def projects_root(monkeypatch, tmp_path):
    root = tmp_path / "projects"
    root.mkdir()
    monkeypatch.setenv("WRITECRAFT_PROJECTS_ROOT", str(root))
    return root


def test_list_templates_includes_builtin():
    templates = manager.list_templates()
    ids = {t.id for t in templates}
    assert "narrative/novel" in ids
    assert "narrative/short_story" in ids
    assert "poetry/collection" in ids
    assert "essay/article" in ids
    assert "academic/paper" in ids
    assert "personal/journal" in ids
    assert "custom/empty" in ids


def test_find_template():
    tpl = manager.find_template("narrative/novel")
    assert tpl is not None
    assert tpl.manifest.name == "Narrative Novel"
    assert tpl.manifest.project_type == "narrative"
    assert tpl.manifest.builtin is True


def test_find_template_missing():
    assert manager.find_template("does/not/exist") is None


def test_create_project_without_template(projects_root):
    p = project_mod.create_project(name="X", type="narrative")
    assert p.manifest is not None
    assert p.manifest.template is None
    # No documents created.
    docs = list((p.dir / "Documents").iterdir())
    assert docs == []


def test_create_project_with_template(projects_root):
    p = project_mod.create_project(
        name="My Novel", type="narrative", template="narrative/novel"
    )
    assert p.manifest.template == "narrative/novel"

    chapter = p.dir / "Documents" / "Chapter_01.md"
    assert chapter.is_file()
    from backend.storage import sidecar

    assert sidecar.sidecar_exists(chapter)

    outline = p.dir / "Notes" / "Outline.md"
    assert outline.is_file()
    assert sidecar.sidecar_exists(outline)


def test_create_project_with_template_mismatched_type(projects_root):
    with pytest.raises(ValueError, match="project_type"):
        project_mod.create_project(
            name="X", type="poetry", template="narrative/novel"
        )


def test_create_project_with_nonexistent_template(projects_root):
    with pytest.raises(ValueError, match="Template not found"):
        project_mod.create_project(
            name="X", type="narrative", template="does/not/exist"
        )


def test_apply_template_generates_fresh_sidecars(projects_root):
    p1 = project_mod.create_project(
        name="One", type="narrative", template="narrative/novel"
    )
    p2 = project_mod.create_project(
        name="Two", type="narrative", template="narrative/novel"
    )

    from backend.storage import document

    d1 = document.read_document(p1.dir / "Documents" / "Chapter_01.md")
    d2 = document.read_document(p2.dir / "Documents" / "Chapter_01.md")
    assert d1.sidecar.id != d2.sidecar.id