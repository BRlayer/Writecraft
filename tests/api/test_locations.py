"""Tests for the Location Manager endpoints."""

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


def test_create_location(client):
    pid = _setup(client)
    r = client.post(
        f"/api/projects/{pid}/locations",
        json={"name": "Eldoria", "kind": "world", "description": "A vast continent."},
    )
    assert r.status_code == 201
    data = r.json()
    assert data["name"] == "Eldoria"
    assert data["kind"] == "world"
    assert data["parent_location_id"] is None


def test_create_location_invalid_kind(client):
    pid = _setup(client)
    r = client.post(
        f"/api/projects/{pid}/locations",
        json={"name": "X", "kind": "bogus"},
    )
    assert r.status_code == 400


def test_create_location_with_parent(client):
    pid = _setup(client)
    world = client.post(
        f"/api/projects/{pid}/locations",
        json={"name": "Eldoria", "kind": "world"},
    ).json()
    region = client.post(
        f"/api/projects/{pid}/locations",
        json={"name": "Valdor", "kind": "region", "parent_location_id": world["id"]},
    ).json()
    assert region["parent_location_id"] == world["id"]


def test_create_location_invalid_parent(client):
    pid = _setup(client)
    r = client.post(
        f"/api/projects/{pid}/locations",
        json={"name": "X", "parent_location_id": "does-not-exist"},
    )
    assert r.status_code == 400


def test_list_locations(client):
    pid = _setup(client)
    client.post(f"/api/projects/{pid}/locations", json={"name": "A"})
    client.post(f"/api/projects/{pid}/locations", json={"name": "B"})
    r = client.get(f"/api/projects/{pid}/locations")
    assert len(r.json()) == 2


def test_update_location(client):
    pid = _setup(client)
    loc = client.post(
        f"/api/projects/{pid}/locations", json={"name": "Old"}
    ).json()
    r = client.patch(
        f"/api/projects/{pid}/locations/{loc['id']}",
        json={"name": "New", "kind": "city"},
    )
    assert r.status_code == 200
    assert r.json()["name"] == "New"
    assert r.json()["kind"] == "city"


def test_delete_location_unlinks_children(client):
    pid = _setup(client)
    parent = client.post(
        f"/api/projects/{pid}/locations", json={"name": "Parent"}
    ).json()
    child = client.post(
        f"/api/projects/{pid}/locations",
        json={"name": "Child", "parent_location_id": parent["id"]},
    ).json()
    client.delete(f"/api/projects/{pid}/locations/{parent['id']}")
    child_after = client.get(f"/api/projects/{pid}/locations/{child['id']}").json()
    assert child_after["parent_location_id"] is None