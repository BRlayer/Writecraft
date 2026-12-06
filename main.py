"""Writecraft - entry point."""

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from backend.api.routes import health

app = FastAPI(title="Writecraft", version="0.1.0")

app.include_router(health.router, prefix="/api")

# Servir el frontend estático en la raíz.
app.mount("/", StaticFiles(directory="frontend", html=True), name="frontend")