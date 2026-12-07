"""Markdown document I/O.

Line endings are normalized to LF on write so hashes are stable across
operating systems. Reads are tolerant (whatever is on disk is returned as-is).
"""

from __future__ import annotations

from pathlib import Path

from backend.storage.filesystem import file_sha256, read_text, text_sha256, write_atomic


def normalize_newlines(text: str) -> str:
    """Normalize CRLF and CR to LF."""
    return text.replace("\r\n", "\n").replace("\r", "\n")


def read_markdown(path: Path) -> str:
    """Read a Markdown file as UTF-8, preserving whatever line endings it has."""
    return read_text(path)


def write_markdown(path: Path, content: str) -> str:
    """Normalize line endings and atomically write. Returns the hash of the
    bytes actually written (so callers can store it in the sidecar without
    re-reading the file)."""
    normalized = normalize_newlines(content)
    write_atomic(path, normalized)
    return text_sha256(normalized)


def markdown_sha256(path: Path) -> str:
    """SHA-256 of the file's raw bytes on disk."""
    return file_sha256(path)