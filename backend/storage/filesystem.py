"""Atomic filesystem helpers.

All writes go through write_atomic(): write to a temp file, fsync, then
os.replace() onto the target. os.replace is atomic on POSIX and on Windows
when source and target are on the same volume.
"""

from __future__ import annotations

import hashlib
import os
import tempfile
from pathlib import Path


def ensure_dir(path: Path) -> Path:
    """Create directory (and parents) if missing. Return the path."""
    path.mkdir(parents=True, exist_ok=True)
    return path


def read_text(path: Path, *, encoding: str = "utf-8") -> str:
    """Read a text file as UTF-8. Raises if missing."""
    return path.read_text(encoding=encoding)


def write_atomic(path: Path, content: str, *, encoding: str = "utf-8") -> None:
    """Atomically write text to path.

    Writes to a temp file in the same directory, fsyncs, then replaces the
    target. If the process crashes mid-write, the original file is intact.
    """
    ensure_dir(path.parent)
    fd, tmp_name = tempfile.mkstemp(
        prefix=f".{path.name}.", suffix=".tmp", dir=str(path.parent)
    )
    tmp_path = Path(tmp_name)
    try:
        with os.fdopen(fd, "w", encoding=encoding, newline="") as f:
            f.write(content)
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp_path, path)
    except BaseException:
        # Clean up the temp file if anything went wrong.
        try:
            tmp_path.unlink(missing_ok=True)
        except OSError:
            pass
        raise


def file_sha256(path: Path) -> str:
    """SHA-256 of a file's raw bytes, hex-encoded."""
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def text_sha256(text: str, *, encoding: str = "utf-8") -> str:
    """SHA-256 of text encoded as UTF-8 (so we can hash before writing)."""
    return hashlib.sha256(text.encode(encoding)).hexdigest()