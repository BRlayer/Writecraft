"""Tests for high-level document operations."""

from __future__ import annotations

from backend.storage import document, sidecar


def test_create_document(tmp_path):
    doc = document.create_document(tmp_path, "Chapter 01", "Hello, world.")
    assert doc.path.exists()
    assert doc.path.name == "Chapter 01.md"
    assert doc.content == "Hello, world."
    assert doc.sidecar is not None
    assert doc.sidecar.title == "Chapter 01"
    assert doc.sidecar_missing is False
    assert doc.externally_modified is False
    # Sidecar exists and has the hash.
    assert sidecar.sidecar_exists(doc.path)
    assert doc.sidecar.content_hash is not None


def test_create_document_normalizes_content(tmp_path):
    doc = document.create_document(tmp_path, "Doc", "a\r\nb\r\n")
    assert doc.path.read_text() == "a\nb\n"


def test_create_document_unique_names(tmp_path):
    d1 = document.create_document(tmp_path, "Chapter", "one")
    d2 = document.create_document(tmp_path, "Chapter", "two")
    d3 = document.create_document(tmp_path, "Chapter", "three")
    assert d1.path.name == "Chapter.md"
    assert d2.path.name == "Chapter (2).md"
    assert d3.path.name == "Chapter (3).md"


def test_create_document_case_insensitive_collision(tmp_path):
    d1 = document.create_document(tmp_path, "Chapter", "one")
    d2 = document.create_document(tmp_path, "chapter", "two")
    assert d1.path.name.lower() != d2.path.name.lower()


def test_read_document_with_sidecar(tmp_path):
    created = document.create_document(tmp_path, "Doc", "hello")
    read = document.read_document(created.path)
    assert read.content == "hello"
    assert read.sidecar is not None
    assert read.sidecar.id == created.sidecar.id
    assert read.externally_modified is False


def test_read_document_missing_sidecar(tmp_path):
    md = tmp_path / "orphan.md"
    md.write_text("no sidecar", encoding="utf-8")
    read = document.read_document(md)
    assert read.sidecar is None
    assert read.sidecar_missing is True


def test_read_document_corrupt_sidecar(tmp_path):
    md = tmp_path / "broken.md"
    md.write_text("content", encoding="utf-8")
    sidecar.sidecar_path_for(md).write_text("{ not json", encoding="utf-8")
    read = document.read_document(md)
    assert read.sidecar is None
    assert read.sidecar_missing is True


def test_read_document_externally_modified(tmp_path):
    created = document.create_document(tmp_path, "Doc", "original")
    # Simulate external modification: change bytes without touching sidecar.
    created.path.write_text("modified externally", encoding="utf-8")
    read = document.read_document(created.path)
    assert read.externally_modified is True


def test_save_document_updates_content_and_hash(tmp_path):
    created = document.create_document(tmp_path, "Doc", "first")
    old_hash = created.sidecar.content_hash

    saved = document.save_document(created.path, "second version")
    assert saved.content == "second version"
    assert saved.sidecar.content_hash != old_hash
    assert saved.externally_modified is False

    # Re-read confirms persistence.
    reloaded = document.read_document(created.path)
    assert reloaded.content == "second version"
    assert reloaded.sidecar.content_hash == saved.sidecar.content_hash


def test_save_document_preserves_uuid(tmp_path):
    created = document.create_document(tmp_path, "Doc", "x")
    saved = document.save_document(created.path, "y")
    assert saved.sidecar.id == created.sidecar.id


def test_save_document_missing_file(tmp_path):
    import pytest

    with pytest.raises(FileNotFoundError):
        document.save_document(tmp_path / "nope.md", "x")


def test_save_document_missing_sidecar(tmp_path):
    import pytest

    md = tmp_path / "orphan.md"
    md.write_text("x", encoding="utf-8")
    with pytest.raises(ValueError):
        document.save_document(md, "y")


def test_rename_document_preserves_uuid(tmp_path):
    created = document.create_document(tmp_path, "Old", "content")
    renamed = document.rename_document(created.path, "New")
    assert renamed.path.name == "New.md"
    assert renamed.sidecar.id == created.sidecar.id
    assert not created.path.exists()
    assert sidecar.sidecar_exists(renamed.path)


def test_rename_document_to_existing_raises(tmp_path):
    import pytest

    d1 = document.create_document(tmp_path, "A", "1")
    document.create_document(tmp_path, "B", "2")
    with pytest.raises(FileExistsError):
        document.rename_document(d1.path, "B")


def test_rename_document_same_name_updates_title(tmp_path):
    created = document.create_document(tmp_path, "Same", "x")
    renamed = document.rename_document(created.path, "Same")
    assert renamed.path == created.path
    assert renamed.sidecar.title == "Same"