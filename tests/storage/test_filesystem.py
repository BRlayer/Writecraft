"""Tests for atomic filesystem helpers."""

from __future__ import annotations

import hashlib

import pytest

from backend.storage import filesystem


def test_ensure_dir_creates(tmp_path):
    target = tmp_path / "a" / "b" / "c"
    result = filesystem.ensure_dir(target)
    assert result == target
    assert target.is_dir()


def test_write_atomic_creates_file(tmp_path):
    p = tmp_path / "x.txt"
    filesystem.write_atomic(p, "hello")
    assert p.read_text() == "hello"


def test_write_atomic_replaces_existing(tmp_path):
    p = tmp_path / "x.txt"
    p.write_text("old")
    filesystem.write_atomic(p, "new")
    assert p.read_text() == "new"


def test_write_atomic_leaves_no_temp_on_success(tmp_path):
    p = tmp_path / "x.txt"
    filesystem.write_atomic(p, "hello")
    leftovers = [f for f in tmp_path.iterdir() if f.name != "x.txt"]
    assert leftovers == []


def test_write_atomic_cleans_temp_on_failure(tmp_path, monkeypatch):
    p = tmp_path / "x.txt"

    def boom(*a, **kw):
        raise RuntimeError("boom")

    # Force os.replace to fail after the temp file is written.
    monkeypatch.setattr(filesystem.os, "replace", boom)
    with pytest.raises(RuntimeError):
        filesystem.write_atomic(p, "hello")

    # No temp files should remain.
    assert list(tmp_path.iterdir()) == []


def test_file_sha256(tmp_path):
    p = tmp_path / "x.bin"
    p.write_bytes(b"hello")
    expected = hashlib.sha256(b"hello").hexdigest()
    assert filesystem.file_sha256(p) == expected


def test_text_sha256():
    expected = hashlib.sha256(b"hello").hexdigest()
    assert filesystem.text_sha256("hello") == expected