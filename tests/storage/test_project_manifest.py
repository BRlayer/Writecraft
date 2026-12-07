"""Tests for the ProjectManifest model and manifest I/O."""

from __future__ import annotations

import json

import pytest
from pydantic import ValidationError

from backend.storage import project_manifest
from backend.storage.project_manifest import MANIFEST_FILENAME, ProjectManifest


def _valid(**overrides) -> dict:
    base = {
        "id": "550e8400-e29b-41d4-a716-446655440000",
        "name": "My Novel",
        "type": "narrative",
        "created_at": "2026-12-07T10:00:00+00:00",
        "updated_at": "2026-12-07T10:00:00+00:00",
    }
    base.update(overrides)
    return base


def test_model_valid_minimal():
    m = ProjectManifest.model_validate(_valid())
    assert m.schema_version == 1
    assert m.status == "active"
    assert m.template is None
    assert m.description == ""
    assert m.objective == ""
    assert m.settings == {}


def test_model_rejects_unknown_type():
    with pytest.raises(ValidationError):
        ProjectManifest.model_validate(_valid(type="unknown"))


def test_model_rejects_unknown_status():
    with pytest.raises(ValidationError):
        ProjectManifest.model_validate(_valid(status="whatever"))


def test_model_rejects_extra_fields():
    with pytest.raises(ValidationError):
        ProjectManifest.model_validate(_valid(unexpected="x"))


def test_model_requires_name():
    data = _valid()
    del data["name"]
    with pytest.raises(ValidationError):
        ProjectManifest.model_validate(data)


def test_model_accepts_empty_settings():
    m = ProjectManifest.model_validate(_valid())
    assert m.settings == {}


def test_model_with_settings():
    m = ProjectManifest.model_validate(_valid(settings={"word_goal": 1000}))
    assert m.settings["word_goal"] == 1000


def test_manifest_path(tmp_path):
    assert project_manifest.manifest_path(tmp_path) == tmp_path / MANIFEST_FILENAME


def test_write_and_read_manifest(tmp_path):
    m = ProjectManifest.model_validate(_valid())
    project_manifest.write_manifest(tmp_path, m)
    assert (tmp_path / MANIFEST_FILENAME).exists()
    loaded = project_manifest.read_manifest(tmp_path)
    assert loaded == m


def test_read_manifest_missing(tmp_path):
    with pytest.raises(FileNotFoundError):
        project_manifest.read_manifest(tmp_path)


def test_read_manifest_invalid_json(tmp_path):
    (tmp_path / MANIFEST_FILENAME).write_text("not json", encoding="utf-8")
    with pytest.raises(json.JSONDecodeError):
        project_manifest.read_manifest(tmp_path)


def test_write_manifest_is_pretty(tmp_path):
    m = ProjectManifest.model_validate(_valid())
    project_manifest.write_manifest(tmp_path, m)
    text = (tmp_path / MANIFEST_FILENAME).read_text()
    assert text.endswith("\n")
    assert "  " in text  # indented