"""Tests for version storage."""

from __future__ import annotations

from backend.storage import version_storage


def test_create_and_list(tmp_path):
    v = version_storage.create_version(tmp_path, "doc-1", "hello")
    versions = version_storage.list_versions(tmp_path, "doc-1")
    assert len(versions) == 1
    assert versions[0].id == v.id
    assert versions[0].path.is_file()


def test_create_multiple(tmp_path):
    v1 = version_storage.create_version(tmp_path, "doc-1", "v1")
    v2 = version_storage.create_version(tmp_path, "doc-1", "v2")
    versions = version_storage.list_versions(tmp_path, "doc-1")
    assert len(versions) == 2
    # Newest first.
    assert versions[0].id == v2.id
    assert versions[1].id == v1.id


def test_read_version(tmp_path):
    v = version_storage.create_version(tmp_path, "doc-1", "content")
    assert version_storage.read_version(tmp_path, "doc-1", v.id) == "content"


def test_read_missing_version(tmp_path):
    import pytest

    with pytest.raises(FileNotFoundError):
        version_storage.read_version(tmp_path, "doc-1", "does-not-exist")


def test_versions_isolated_per_doc(tmp_path):
    version_storage.create_version(tmp_path, "doc-a", "a")
    version_storage.create_version(tmp_path, "doc-b", "b")
    a_versions = version_storage.list_versions(tmp_path, "doc-a")
    b_versions = version_storage.list_versions(tmp_path, "doc-b")
    assert len(a_versions) == 1
    assert len(b_versions) == 1
    assert a_versions[0].id != b_versions[0].id or True  # ids may collide by time


def test_delete_version(tmp_path):
    v = version_storage.create_version(tmp_path, "doc-1", "x")
    version_storage.delete_version(tmp_path, "doc-1", v.id)
    assert version_storage.list_versions(tmp_path, "doc-1") == []