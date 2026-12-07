"""Tests for the DocumentSidecar model and I/O."""

from __future__ import annotations

import json

import pytest
from pydantic import ValidationError

from backend.storage import sidecar
from backend.storage.sidecar import SIDECAR_SUFFIX, DocumentSidecar


def _valid(**overrides) -> dict:
    base = {
        "id": "550e8400-e29b-41d4-a716-446655440000",
        "title": "Chapter 01",
        "created_at": "2026-12-07T10:00:00+00:00",
        "updated_at": "2026-12-07T10:00:00+00:00",
    }
    base.update(overrides)
    return base


def test_model_valid():
    sc = DocumentSidecar.model_validate(_valid())
    assert sc.schema_version == 1
    assert sc.type == "document"
    assert sc.format == "markdown"
    assert sc.tags == []
    assert sc.properties == {}


def test_model_rejects_extra_fields():
    with pytest.raises(ValidationError):
        DocumentSidecar.model_validate(_valid(unexpected="x"))


def test_model_requires_id():
    with pytest.raises(ValidationError):
        DocumentSidecar.model_validate({k: v for k, v in _valid().items() if k != "id"})


def test_sidecar_path_for(tmp_path):
    md = tmp_path / "Chapter.md"
    expected = tmp_path / f"Chapter.md{SIDECAR_SUFFIX}"
    assert sidecar.sidecar_path_for(md) == expected


def test_write_and_read_sidecar(tmp_path):
    md = tmp_path / "Chapter.md"
    md.write_text("content", encoding="utf-8")
    sc = DocumentSidecar.model_validate(_valid(content_hash="abc"))

    sidecar.write_sidecar(md, sc)
    assert sidecar.sidecar_exists(md)

    loaded = sidecar.read_sidecar(md)
    assert loaded == sc


def test_read_sidecar_missing_raises(tmp_path):
    md = tmp_path / "Chapter.md"
    md.write_text("content", encoding="utf-8")
    with pytest.raises(FileNotFoundError):
        sidecar.read_sidecar(md)


def test_read_sidecar_invalid_json(tmp_path):
    md = tmp_path / "Chapter.md"
    md.write_text("content", encoding="utf-8")
    sidecar.sidecar_path_for(md).write_text("not json", encoding="utf-8")
    with pytest.raises(json.JSONDecodeError):
        sidecar.read_sidecar(md)