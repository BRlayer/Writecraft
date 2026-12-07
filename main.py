"""Writecraft - entry point."""

from contextlib import asynccontextmanager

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
app.include_router(trash.router, prefix="/api")
app.include_router(templates.router, prefix="/api")
app.include_router(documents.router, prefix="/api")

# Servir el frontend estático en la raíz.
app.mount("/", StaticFiles(directory="frontend", html=True), name="frontend")