"""Project completion: mark as completed and award IP by length."""

from __future__ import annotations

import sqlite3
from datetime import UTC, datetime

from backend.core.gamification import points
from backend.core.projects import project as project_mod
from backend.core.projects.project import Project
from backend.database.repositories import documents as docs_repo
from backend.database.repositories import gamification as gam_repo
from backend.core.gamification import achievements as ach_mod


def complete_project(conn: sqlite3.Connection, project: Project) -> tuple[Project, int]:
    """Mark the project as completed and award IP by total word count.

    Idempotent: if the project is already 'completed', returns (project, 0).

    Returns (updated_project, ip_awarded).
    """
    if project.manifest is None:
        raise ValueError("Project has no valid manifest")
    if project.manifest.status == "completed":
        return project, 0

    # Compute total words across indexed documents.
    docs = docs_repo.list_by_project(conn, project.uuid)
    total_words = sum((d["word_count"] or 0) for d in docs)

    # Update manifest.
    project.manifest.status = "completed"
    project.manifest.updated_at = datetime.now(UTC).isoformat()
    saved = project_mod.save_manifest(project, project.manifest)

    # Award IP.
    ip = points.project_completion_reward(total_words)
    gam_repo.add_ip(
        conn,
        amount=ip,
        reason=f"project_completed:{project.uuid}",
        metadata=f'{{"total_words": {total_words}, "project_uuid": "{project.uuid}"}}',
        created_at=datetime.now(UTC).isoformat(),
    )
    # Evaluate achievements — the completed project counts toward Finisher.
    ach_mod.evaluate_all(conn)

    return saved, ip