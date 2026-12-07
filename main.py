"""Writecraft - entry point."""

import sys
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from backend.api.routes import documents, health, projects, templates, trash
from backend.database.connection import init_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(title="Writecraft", version="0.1.0", lifespan=lifespan)

app.include_router(health.router, prefix="/api")
app.include_router(projects.router, prefix="/api")
app.include_router(documents.router, prefix="/api")
app.include_router(templates.router, prefix="/api")
app.include_router(trash.router, prefix="/api")


def _frontend_dir() -> Path:
    """Prefer built assets (dist/) if present; otherwise serve source dir."""
    dist = Path("frontend") / "dist"
    if dist.is_dir():
        return dist
    return Path("frontend")


_frontend = _frontend_dir()
print(f"[writecraft] serving frontend from: {_frontend.resolve()}", file=sys.stderr)
app.mount("/", StaticFiles(directory=_frontend, html=True), name="frontend")