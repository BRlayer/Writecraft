"""Tests for the relationships endpoints."""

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
    pid = client.post(
        "/api/projects", json={"name": "P", "type": "narrative"}
    ).json()["uuid"]
    a = client.post(f"/api/projects/{pid}/characters", json={"name": "Alice"}).json()
    b = client.post(f"/api/projects/{pid}/characters", json={"name": "Bob"}).json()
    return pid, a["id"], b["id"]


def test_create_relationship(client):
    pid, a, b = _setup(client)
    r = client.post(
        f"/api/projects/{pid}/relationships",
        json={"from_character_id": a, "to_character_id": b, "kind": "friend", "bidirectional": True},
    )
    assert r.status_code == 201
    data = r.json()
    assert data["kind"] == "friend"
    assert data["bidirectional"] == 1


def test_create_relationship_invalid_kind(client):
    pid, a, b = _setup(client)
    r = client.post(
        f"/api/projects/{pid}/relationships",
        json={"from_character_id": a, "to_character_id": b, "kind": "bogus"},
    )
    assert r.status_code == 400


def test_create_relationship_self_link(client):
    pid, a, _ = _setup(client)
    r = client.post(
        f"/api/projects/{pid}/relationships",
        json={"from_character_id": a, "to_character_id": a},
    )
    assert r.status_code == 400


def test_create_relationship_missing_character(client):
    pid, a, _ = _setup(client)
    r = client.post(
        f"/api/projects/{pid}/relationships",
        json={"from_character_id": a, "to_character_id": "does-not-exist"},
    )
    assert r.status_code == 400


def test_list_relationships(client):
    pid, a, b = _setup(client)
    client.post(
        f"/api/projects/{pid}/relationships",
        json={"from_character_id": a, "to_character_id": b},
    )
    r = client.get(f"/api/projects/{pid}/relationships")
    assert len(r.json()) == 1


def test_update_relationship(client):
    pid, a, b = _setup(client)
    rel = client.post(
        f"/api/projects/{pid}/relationships",
        json={"from_character_id": a, "to_character_id": b, "kind": "other"},
    ).json()
    r = client.patch(
        f"/api/projects/{pid}/relationships/{rel['id']}",
        json={"kind": "enemy", "bidirectional": False},
    )
    assert r.status_code == 200
    assert r.json()["kind"] == "enemy"


def test_delete_relationship(client):
    pid, a, b = _setup(client)
    rel = client.post(
        f"/api/projects/{pid}/relationships",
        json={"from_character_id": a, "to_character_id": b},
    ).json()
    r = client.delete(f"/api/projects/{pid}/relationships/{rel['id']}")
    assert r.status_code == 204