"""Tests for the Idea Vault endpoints."""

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


def test_create_idea_minimal(client):
    r = client.post("/api/ideas", json={"content": "A cool idea."})
    assert r.status_code == 201
    data = r.json()
    assert data["content"] == "A cool idea."
    assert data["title"] == "A cool idea."
    assert data["category"] == "idea"
    assert data["status"] == "pending"
    assert data["tags"] == []


def test_create_idea_with_title_and_tags(client):
    r = client.post(
        "/api/ideas",
        json={
            "title": "Opening line",
            "content": "The city was quiet that night.",
            "category": "phrase",
            "tags": ["opening", "night"],
        },
    )
    assert r.status_code == 201
    data = r.json()
    assert data["title"] == "Opening line"
    assert data["category"] == "phrase"
    assert data["tags"] == ["opening", "night"]


def test_create_idea_invalid_category(client):
    r = client.post("/api/ideas", json={"content": "x", "category": "nope"})
    assert r.status_code == 400


def test_list_ideas(client):
    client.post("/api/ideas", json={"content": "one"})
    client.post("/api/ideas", json={"content": "two"})
    r = client.get("/api/ideas")
    assert r.status_code == 200
    assert len(r.json()) == 2


def test_list_ideas_filter_by_status(client):
    r1 = client.post("/api/ideas", json={"content": "one"}).json()
    client.post("/api/ideas", json={"content": "two"})
    client.patch(f"/api/ideas/{r1['id']}", json={"status": "developed"})

    r = client.get("/api/ideas", params={"status": "developed"})
    assert len(r.json()) == 1
    assert r.json()[0]["content"] == "one"


def test_get_idea(client):
    idea = client.post("/api/ideas", json={"content": "hello"}).json()
    r = client.get(f"/api/ideas/{idea['id']}")
    assert r.status_code == 200
    assert r.json()["content"] == "hello"


def test_get_idea_404(client):
    r = client.get("/api/ideas/does-not-exist")
    assert r.status_code == 404


def test_update_idea(client):
    idea = client.post("/api/ideas", json={"content": "old"}).json()
    r = client.patch(
        f"/api/ideas/{idea['id']}",
        json={"content": "new", "status": "archived"},
    )
    assert r.status_code == 200
    assert r.json()["content"] == "new"
    assert r.json()["status"] == "archived"


def test_delete_idea(client):
    idea = client.post("/api/ideas", json={"content": "x"}).json()
    r = client.delete(f"/api/ideas/{idea['id']}")
    assert r.status_code == 204
    r = client.get(f"/api/ideas/{idea['id']}")
    assert r.status_code == 404


def test_summary(client):
    client.post("/api/ideas", json={"content": "one"})
    d = client.post("/api/ideas", json={"content": "two"}).json()
    client.patch(f"/api/ideas/{d['id']}", json={"status": "developed"})
    a = client.post("/api/ideas", json={"content": "three"}).json()
    client.patch(f"/api/ideas/{a['id']}", json={"status": "archived"})

    r = client.get("/api/ideas/summary")
    assert r.status_code == 200
    data = r.json()
    assert data["pending"] == 1
    assert data["developed"] == 1
    assert data["archived"] == 1
    assert data["total"] == 3

def test_convert_idea_to_document(client):
    # Create a project.
    pid = client.post(
        "/api/projects", json={"name": "P", "type": "narrative"}
    ).json()["uuid"]

    # Create an idea.
    idea = client.post(
        "/api/ideas",
        json={"title": "Opening", "content": "The city was quiet.\n\nThen it wasn't."},
    ).json()

    # Convert.
    r = client.post(
        f"/api/ideas/{idea['id']}/convert",
        json={"project_uuid": pid, "folder": "Documents", "title": "Chapter 0"},
    )
    assert r.status_code == 200
    data = r.json()
    assert data["idea_id"] == idea["id"]
    assert data["document_uuid"]
    assert data["project_uuid"] == pid

    # The document exists and has the content.
    doc = client.get(f"/api/projects/{pid}/documents/{data['document_uuid']}")
    assert doc.status_code == 200
    assert "The city was quiet." in doc.json()["content"]
    assert "# Chapter 0" in doc.json()["content"]

    # The idea is now developed and references the document.
    updated = client.get(f"/api/ideas/{idea['id']}").json()
    assert updated["status"] == "developed"
    assert updated["project_uuid"] == pid
    assert updated["document_uuid"] == data["document_uuid"]


def test_convert_idea_missing_project(client):
    idea = client.post("/api/ideas", json={"content": "x"}).json()
    r = client.post(
        f"/api/ideas/{idea['id']}/convert",
        json={"project_uuid": "does-not-exist"},
    )
    assert r.status_code == 404


def test_convert_idea_missing_idea(client):
    r = client.post(
        "/api/ideas/does-not-exist/convert",
        json={"project_uuid": "x"},
    )
    assert r.status_code == 404