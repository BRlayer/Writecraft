"""Tests for the Character Manager endpoints."""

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


def _setup(client):
    return client.post(
        "/api/projects", json={"name": "P", "type": "narrative"}
    ).json()["uuid"]


def test_create_character_minimal(client):
    pid = _setup(client)
    r = client.post(
        f"/api/projects/{pid}/characters",
        json={"name": "Alice"},
    )
    assert r.status_code == 201
    data = r.json()
    assert data["name"] == "Alice"
    assert data["role"] == "supporting"
    assert data["description"] == ""
    assert data["project_uuid"] == pid


def test_create_character_full(client):
    pid = _setup(client)
    r = client.post(
        f"/api/projects/{pid}/characters",
        json={
            "name": "Villain",
            "role": "antagonist",
            "description": "The bad guy",
            "age": "unknown",
            "motivation": "power",
        },
    )
    assert r.status_code == 201
    data = r.json()
    assert data["role"] == "antagonist"
    assert data["motivation"] == "power"


def test_create_character_invalid_role(client):
    pid = _setup(client)
    r = client.post(
        f"/api/projects/{pid}/characters",
        json={"name": "X", "role": "bogus"},
    )
    assert r.status_code == 400


def test_create_character_missing_project(client):
    r = client.post(
        "/api/projects/does-not-exist/characters",
        json={"name": "X"},
    )
    assert r.status_code == 404


def test_list_characters(client):
    pid = _setup(client)
    client.post(f"/api/projects/{pid}/characters", json={"name": "Alice"})
    client.post(f"/api/projects/{pid}/characters", json={"name": "Bob"})
    r = client.get(f"/api/projects/{pid}/characters")
    assert r.status_code == 200
    assert len(r.json()) == 2


def test_list_characters_filter_by_role(client):
    pid = _setup(client)
    client.post(f"/api/projects/{pid}/characters", json={"name": "Alice", "role": "protagonist"})
    client.post(f"/api/projects/{pid}/characters", json={"name": "Bob", "role": "supporting"})

    r = client.get(f"/api/projects/{pid}/characters", params={"role": "protagonist"})
    assert len(r.json()) == 1
    assert r.json()[0]["name"] == "Alice"


def test_get_character(client):
    pid = _setup(client)
    char = client.post(f"/api/projects/{pid}/characters", json={"name": "Alice"}).json()
    r = client.get(f"/api/projects/{pid}/characters/{char['id']}")
    assert r.status_code == 200
    assert r.json()["name"] == "Alice"


def test_get_character_404(client):
    pid = _setup(client)
    r = client.get(f"/api/projects/{pid}/characters/does-not-exist")
    assert r.status_code == 404


def test_update_character(client):
    pid = _setup(client)
    char = client.post(f"/api/projects/{pid}/characters", json={"name": "Alice"}).json()
    r = client.patch(
        f"/api/projects/{pid}/characters/{char['id']}",
        json={"name": "Alicia", "role": "protagonist"},
    )
    assert r.status_code == 200
    assert r.json()["name"] == "Alicia"
    assert r.json()["role"] == "protagonist"


def test_delete_character(client):
    pid = _setup(client)
    char = client.post(f"/api/projects/{pid}/characters", json={"name": "Alice"}).json()
    r = client.delete(f"/api/projects/{pid}/characters/{char['id']}")
    assert r.status_code == 204
    r = client.get(f"/api/projects/{pid}/characters/{char['id']}")
    assert r.status_code == 404