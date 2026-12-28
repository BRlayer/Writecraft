"""Tests for the Rules Manager endpoints."""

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
    return pid


def test_create_rule_minimal(client):
    pid = _setup(client)
    r = client.post(
        f"/api/projects/{pid}/rules",
        json={"title": "Magic requires blood"},
    )
    assert r.status_code == 201
    data = r.json()
    assert data["title"] == "Magic requires blood"
    assert data["category"] == "other"
    assert data["scope"] == "world"
    assert data["active"] == 1
    assert data["tags"] == []
    assert data["character_ids"] == []


def test_create_rule_full(client):
    pid = _setup(client)
    r = client.post(
        f"/api/projects/{pid}/rules",
        json={
            "title": "Curse of the Vale",
            "description": "Transmitted through the maternal line.",
            "category": "curse",
            "scope": "character",
            "consequence": "Lose memory each full moon",
            "tags": ["maldición", "familia"],
        },
    )
    assert r.status_code == 201
    data = r.json()
    assert data["category"] == "curse"
    assert data["scope"] == "character"
    assert data["consequence"] == "Lose memory each full moon"
    assert "maldición" in data["tags"]


def test_create_rule_invalid_category(client):
    pid = _setup(client)
    r = client.post(
        f"/api/projects/{pid}/rules",
        json={"title": "X", "category": "bogus"},
    )
    assert r.status_code == 400


def test_create_rule_with_characters(client):
    pid = _setup(client)
    ch = client.post(
        f"/api/projects/{pid}/characters", json={"name": "Elena"}
    ).json()
    r = client.post(
        f"/api/projects/{pid}/rules",
        json={"title": "Rule X", "character_ids": [ch["id"]]},
    )
    assert r.status_code == 201
    assert r.json()["character_ids"] == [ch["id"]]


def test_create_rule_invalid_character(client):
    pid = _setup(client)
    r = client.post(
        f"/api/projects/{pid}/rules",
        json={"title": "X", "character_ids": ["does-not-exist"]},
    )
    assert r.status_code == 400


def test_list_rules_filter_category(client):
    pid = _setup(client)
    client.post(f"/api/projects/{pid}/rules", json={"title": "A", "category": "magic"})
    client.post(f"/api/projects/{pid}/rules", json={"title": "B", "category": "curse"})

    r = client.get(f"/api/projects/{pid}/rules", params={"category": "magic"})
    assert len(r.json()) == 1
    assert r.json()[0]["title"] == "A"


def test_update_rule(client):
    pid = _setup(client)
    rule = client.post(
        f"/api/projects/{pid}/rules", json={"title": "Old"}
    ).json()
    r = client.patch(
        f"/api/projects/{pid}/rules/{rule['id']}",
        json={"title": "New", "active": False, "status_note": "Broken in chapter 12"},
    )
    assert r.status_code == 200
    data = r.json()
    assert data["title"] == "New"
    assert data["active"] == 0
    assert data["status_note"] == "Broken in chapter 12"


def test_delete_rule(client):
    pid = _setup(client)
    rule = client.post(f"/api/projects/{pid}/rules", json={"title": "X"}).json()
    r = client.delete(f"/api/projects/{pid}/rules/{rule['id']}")
    assert r.status_code == 204
    r = client.get(f"/api/projects/{pid}/rules/{rule['id']}")
    assert r.status_code == 404