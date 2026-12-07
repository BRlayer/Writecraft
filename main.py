"""Writecraft - entry point."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from backend.api.routes import health
from backend.database.connection import init_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure DB exists and is migrated before serving.
    init_db()
    yield


app = FastAPI(title="Writecraft", version="0.1.0", lifespan=lifespan)

app.include_router(health.router, prefix="/api")

# Servir el frontend estático en la raíz.
app.mount("/", StaticFiles(directory="frontend", html=True), name="frontend")