"""Writecraft - entry point."""

import sys
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from backend.api.routes import (
    admin,
    chapters,
    characters,
    documents,
    gamification,
    health,
    ideas,
    locations,
    plots,
    projects,
    relationships,
    rules,
    sessions,
    stats,
    templates,
    timeline,
    trash,
)
from backend.core.sessions import service as sessions_service
from backend.database.connection import get_connection, init_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()

    # Close writing sessions left open by a crash or restart.
    conn = get_connection()
    try:
        sessions_service.close_stale_sessions(conn)

        # Ensure active challenges exist for today/this week.
        try:
            from backend.core.gamification import challenges as ch_mod
            ch_mod.ensure_active_challenges(conn)
        except Exception:
            pass
    finally:
        conn.close()

    yield


app = FastAPI(title="Writecraft", version="0.1.0", lifespan=lifespan)

app.include_router(health.router, prefix="/api")
app.include_router(projects.router, prefix="/api")
app.include_router(documents.router, prefix="/api")
app.include_router(sessions.router, prefix="/api")
app.include_router(templates.router, prefix="/api")
app.include_router(trash.router, prefix="/api")
app.include_router(stats.router, prefix="/api")
app.include_router(gamification.router, prefix="/api")
app.include_router(admin.router, prefix="/api")
app.include_router(ideas.router, prefix="/api")
app.include_router(characters.router, prefix="/api")
app.include_router(relationships.router, prefix="/api")
app.include_router(timeline.router, prefix="/api")
app.include_router(locations.router, prefix="/api")
app.include_router(plots.router, prefix="/api")
app.include_router(chapters.router, prefix="/api")
app.include_router(rules.router, prefix="/api")

def _frontend_dir() -> Path:
    dist = Path("frontend") / "dist"
    if dist.is_dir():
        return dist
    return Path("frontend")


_frontend = _frontend_dir()
print(f"[writecraft] serving frontend from: {_frontend.resolve()}", file=sys.stderr)
app.mount("/", StaticFiles(directory=_frontend, html=True), name="frontend")