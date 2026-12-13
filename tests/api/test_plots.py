"""Tests for the Plot Manager endpoints."""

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


def test_create_plot(client):
    pid = _setup(client)
    r = client.post(
        f"/api/projects/{pid}/plots",
        json={"title": "Main plot", "description": "The hero's journey."},
    )
    assert r.status_code == 201
    data = r.json()
    assert data["title"] == "Main plot"
    assert data["status"] == "planned"


def test_create_plot_invalid_status(client):
    pid = _setup(client)
    r = client.post(
        f"/api/projects/{pid}/plots",
        json={"title": "X", "status": "bogus"},
    )
    assert r.status_code == 400


def test_list_plots_ordered(client):
    pid = _setup(client)
    client.post(f"/api/projects/{pid}/plots", json={"title": "B", "order_index": 2})
    client.post(f"/api/projects/{pid}/plots", json={"title": "A", "order_index": 1})
    r = client.get(f"/api/projects/{pid}/plots")
    assert [p["title"] for p in r.json()] == ["A", "B"]


def test_get_plot(client):
    pid = _setup(client)
    plot = client.post(f"/api/projects/{pid}/plots", json={"title": "X"}).json()
    r = client.get(f"/api/projects/{pid}/plots/{plot['id']}")
    assert r.status_code == 200
    assert r.json()["title"] == "X"


def test_get_plot_404(client):
    pid = _setup(client)
    r = client.get(f"/api/projects/{pid}/plots/does-not-exist")
    assert r.status_code == 404


def test_update_plot_status(client):
    pid = _setup(client)
    plot = client.post(f"/api/projects/{pid}/plots", json={"title": "X"}).json()
    r = client.patch(
        f"/api/projects/{pid}/plots/{plot['id']}",
        json={"status": "done"},
    )
    assert r.status_code == 200
    assert r.json()["status"] == "done"


def test_delete_plot(client):
    pid = _setup(client)
    plot = client.post(f"/api/projects/{pid}/plots", json={"title": "X"}).json()
    r = client.delete(f"/api/projects/{pid}/plots/{plot['id']}")
    assert r.status_code == 204