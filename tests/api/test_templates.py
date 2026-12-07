"""Tests for the templates endpoint."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from main import app


@pytest.fixture
def client(monkeypatch, tmp_path):
    projects_root = tmp_path / "projects"
    projects_root.mkdir()
    monkeypatch.setenv("WRITECRAFT_PROJECTS_ROOT", str(projects_root))

    db = tmp_path / "test.db"
    monkeypatch.setattr("backend.database.connection.DEFAULT_DB_PATH", db)

    with TestClient(app) as c:
        yield c


def test_list_templates(client):
    r = client.get("/api/templates")
    assert r.status_code == 200
    data = r.json()
    ids = {t["id"] for t in data}
    assert "narrative/novel" in ids
    assert "custom/empty" in ids


def test_create_project_with_template(client):
    r = client.post(
        "/api/projects",
        json={
            "name": "My Novel",
            "type": "narrative",
            "template": "narrative/novel",
        },
    )
    assert r.status_code == 201
    data = r.json()
    assert data["template"] == "narrative/novel"


def test_create_project_with_mismatched_template(client):
    r = client.post(
        "/api/projects",
        json={
            "name": "X",
            "type": "poetry",
            "template": "narrative/novel",
        },
    )
    assert r.status_code == 400


def test_create_project_with_missing_template(client):
    r = client.post(
        "/api/projects",
        json={
            "name": "X",
            "type": "narrative",
            "template": "does/not/exist",
        },
    )
    assert r.status_code == 400