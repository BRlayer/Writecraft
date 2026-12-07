"""Tests for Markdown I/O and hash stability."""

from __future__ import annotations

from backend.storage import markdown


def test_normalize_newlines_crlf():
    assert markdown.normalize_newlines("a\r\nb") == "a\nb"


def test_normalize_newlines_cr():
    assert markdown.normalize_newlines("a\rb") == "a\nb"


def test_normalize_newlines_noop():
    assert markdown.normalize_newlines("a\nb") == "a\nb"


def test_write_markdown_normalizes_and_hashes(tmp_path):
    p = tmp_path / "doc.md"
    digest = markdown.write_markdown(p, "line1\r\nline2\r\n")
    assert p.read_text() == "line1\nline2\n"
    # Hash returned matches bytes on disk.
    assert digest == markdown.markdown_sha256(p)


def test_write_markdown_stable_across_line_endings(tmp_path):
    p1 = tmp_path / "a.md"
    p2 = tmp_path / "b.md"
    h1 = markdown.write_markdown(p1, "a\r\nb")
    h2 = markdown.write_markdown(p2, "a\nb")
    assert h1 == h2


def test_read_markdown_preserves_content(tmp_path):
    p = tmp_path / "doc.md"
    p.write_text("hello\n", encoding="utf-8")
    assert markdown.read_markdown(p) == "hello\n"