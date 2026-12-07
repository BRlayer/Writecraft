"""Tests for the stats endpoints."""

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


def _seed_activity(client, date_str, net=0, sessions=1, active=0):
    """Insert activity via a raw SQL call through the DB used by the app."""
    from backend.database.connection import get_connection
    conn = get_connection()
    conn.execute(
        """
        INSERT INTO activity_daily
          (date, words_written, words_deleted, net_words, active_seconds, sessions_count)
        VALUES (?, ?, 0, ?, ?, ?)
        ON CONFLICT(date) DO UPDATE SET
          net_words = excluded.net_words,
          active_seconds = excluded.active_seconds,
          sessions_count = excluded.sessions_count,
          words_written = excluded.words_written
        """,
        (date_str, max(net, 0), net, active, sessions),
    )
    conn.close()


def test_overview_empty(client):
    r = client.get("/api/stats/overview")
    assert r.status_code == 200
    data = r.json()
    assert data["total_words_written"] == 0
    assert data["current_streak"] == 0
    assert data["best_streak"] == 0


def test_overview_with_data(client):
    from datetime import date, timedelta
    today = date.today()
    _seed_activity(client, today.isoformat(), net=100, sessions=1, active=1800)
    _seed_activity(client, (today - timedelta(days=1)).isoformat(), net=50, sessions=1, active=900)

    r = client.get("/api/stats/overview")
    data = r.json()
    assert data["total_words_written"] == 150
    assert data["current_streak"] == 2
    assert data["total_sessions"] == 2


def test_weekly_pads_missing_days(client):
    r = client.get("/api/stats/weekly?days=7")
    assert r.status_code == 200
    data = r.json()
    assert len(data["days"]) == 7
    assert all("date" in d for d in data["days"])


def test_weekly_with_data(client):
    from datetime import date
    _seed_activity(client, date.today().isoformat(), net=42)
    r = client.get("/api/stats/weekly?days=7")
    data = r.json()
    today_entry = next(d for d in data["days"] if d["date"] == date.today().isoformat())
    assert today_entry["net_words"] == 42


def test_today_empty(client):
    r = client.get("/api/stats/today")
    assert r.status_code == 200
    assert r.json()["net_words"] == 0


def test_today_with_data(client):
    from datetime import date
    _seed_activity(client, date.today().isoformat(), net=33, active=600)
    r = client.get("/api/stats/today")
    data = r.json()
    assert data["net_words"] == 33
    assert data["active_seconds"] == 600


def test_recent_sessions_empty(client):
    r = client.get("/api/stats/recent-sessions")
    assert r.status_code == 200
    assert r.json() == []


def test_recent_sessions_with_data(client):
    # Create a project + doc + session manually via the API.
    pid = client.post(
        "/api/projects", json={"name": "P", "type": "narrative"}
    ).json()["uuid"]
    did = client.post(
        f"/api/projects/{pid}/documents",
        json={"title": "Doc", "content": "hello world"},
    ).json()["uuid"]

    sid = client.post(
        "/api/sessions/start",
        json={"project_uuid": pid, "document_uuid": did},
    ).json()["id"]
    client.post(f"/api/sessions/{sid}/end")

    r = client.get("/api/stats/recent-sessions")
    data = r.json()
    assert len(data) == 1
    assert data[0]["document_title"] == "Doc"

def test_overview_includes_averages_and_records(client):
    from datetime import date, timedelta
    today = date.today()
    _seed_activity(client, today.isoformat(), net=100, sessions=1, active=1800)
    _seed_activity(client, (today - timedelta(days=1)).isoformat(), net=50, sessions=1, active=900)

    r = client.get("/api/stats/overview")
    data = r.json()

    assert data["record_words_in_a_day"] == 100
    assert data["record_words_in_a_week"] >= 100  # at least the single-day max
    assert data["avg_words_per_active_day"] > 0
    assert data["total_challenges_completed"] == 0


def test_monthly_pads_missing_months(client):
    r = client.get("/api/stats/monthly?months=12")
    assert r.status_code == 200
    data = r.json()
    assert len(data["months"]) == 12
    assert all("month" in m for m in data["months"])


def test_monthly_with_data(client):
    from datetime import date
    _seed_activity(client, date.today().isoformat(), net=42)
    r = client.get("/api/stats/monthly?months=12")
    data = r.json()
    current_month = date.today().strftime("%Y-%m")
    entry = next(m for m in data["months"] if m["month"] == current_month)
    assert entry["net_words"] == 42
    assert entry["active_days"] >= 1

def test_weekly_record_same_week(client):
    """Insert Tuesday + Wednesday of the current week and verify the sum."""
    from datetime import date, timedelta
    today = date.today()
    # Move to this week's Tuesday (weekday() == 1).
    days_since_tuesday = (today.weekday() - 1) % 7
    tuesday = today - timedelta(days=days_since_tuesday)
    wednesday = tuesday + timedelta(days=1)

    _seed_activity(client, tuesday.isoformat(), net=100, sessions=1)
    _seed_activity(client, wednesday.isoformat(), net=50, sessions=1)

    r = client.get("/api/stats/overview")
    assert r.json()["record_words_in_a_week"] >= 150