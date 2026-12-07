"""Tests for recovery storage."""

from __future__ import annotations

import pytest

from backend.storage import recovery_storage


def test_write_and_read(tmp_path):
    info = recovery_storage.write_recovery(tmp_path, "doc-1", "content")
    assert info.path.is_file()
    assert recovery_storage.read_recovery(tmp_path, "doc-1") == "content"


def test_read_missing(tmp_path):
    with pytest.raises(FileNotFoundError):
        recovery_storage.read_recovery(tmp_path, "doc-1")


def test_delete(tmp_path):
    recovery_storage.write_recovery(tmp_path, "doc-1", "x")
    recovery_storage.delete_recovery(tmp_path, "doc-1")
    assert not recovery_storage.recovery_exists(tmp_path, "doc-1")


def test_list_recovery(tmp_path):
    recovery_storage.write_recovery(tmp_path, "doc-1", "a")
    recovery_storage.write_recovery(tmp_path, "doc-2", "b")
    entries = recovery_storage.list_recovery(tmp_path)
    uuids = {uid for uid, _ in entries}
    assert uuids == {"doc-1", "doc-2"}


def test_overwrite_recovery(tmp_path):
    recovery_storage.write_recovery(tmp_path, "doc-1", "v1")
    recovery_storage.write_recovery(tmp_path, "doc-1", "v2")
    assert recovery_storage.read_recovery(tmp_path, "doc-1") == "v2"