"""Rules endpoints (project-scoped)."""

from __future__ import annotations

import sqlite3
import uuid
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException

from backend.api.dependencies import get_db
from backend.api.schemas.rule import (
    CATEGORIES,
    SCOPES,
    RuleCreateRequest,
    RuleResponse,
    RuleUpdateRequest,
)
from backend.database.repositories import characters as chars_repo
from backend.database.repositories import rules as rules_repo
from backend.storage import paths

router = APIRouter(prefix="/projects/{project_uuid}/rules", tags=["rules"])


def _now_iso() -> str:
    return datetime.now(UTC).isoformat()


def _validate_category(category: str) -> None:
    if category not in CATEGORIES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid category {category!r}. Allowed: {list(CATEGORIES)}",
        )


def _validate_scope(scope: str) -> None:
    if scope not in SCOPES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid scope {scope!r}. Allowed: {list(SCOPES)}",
        )


def _load_project_or_404(project_uuid: str) -> None:
    project_dir = paths.get_projects_root() / project_uuid
    if not project_dir.is_dir():
        raise HTTPException(status_code=404, detail=f"Project {project_uuid} not found")


def _ensure_character_exists(conn: sqlite3.Connection, project_uuid: str, cid: str) -> None:
    row = chars_repo.get(conn, cid)
    if row is None or row["project_uuid"] != project_uuid:
        raise HTTPException(status_code=400, detail=f"Character {cid} not found in project")


def _to_response(conn: sqlite3.Connection, row: dict) -> RuleResponse:
    rule_id = row["id"]
    return RuleResponse(
        id=rule_id,
        project_uuid=row["project_uuid"],
        title=row["title"],
        description=row["description"],
        category=row["category"],
        scope=row["scope"],
        scope_uuid=row["scope_uuid"],
        consequence=row["consequence"],
        status_note=row["status_note"],
        exception_of=row["exception_of"],
        active=row["active"],
        tags=rules_repo.get_tags(conn, rule_id),
        character_ids=rules_repo.get_characters(conn, rule_id),
        created_at=row["created_at"],
        updated_at=row["updated_at"],
    )


@router.get("", response_model=list[RuleResponse])
def list_rules(
    project_uuid: str,
    category: str | None = None,
    scope: str | None = None,
    active: bool | None = None,
    conn: sqlite3.Connection = Depends(get_db),
) -> list[RuleResponse]:
    _load_project_or_404(project_uuid)
    if category is not None:
        _validate_category(category)
    if scope is not None:
        _validate_scope(scope)
    rows = rules_repo.list_by_project(
        conn,
        project_uuid,
        category=category,
        scope=scope,
        active=(1 if active else 0) if active is not None else None,
    )
    return [_to_response(conn, r) for r in rows]


@router.post("", response_model=RuleResponse, status_code=201)
def create_rule(
    project_uuid: str,
    body: RuleCreateRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> RuleResponse:
    _load_project_or_404(project_uuid)
    _validate_category(body.category)
    _validate_scope(body.scope)
    for cid in body.character_ids:
        _ensure_character_exists(conn, project_uuid, cid)

    rule_id = str(uuid.uuid4())
    now = _now_iso()
    rules_repo.insert(
        conn,
        id=rule_id,
        project_uuid=project_uuid,
        title=body.title.strip(),
        description=body.description,
        category=body.category,
        scope=body.scope,
        scope_uuid=body.scope_uuid,
        consequence=body.consequence,
        status_note=body.status_note,
        exception_of=body.exception_of,
        active=1 if body.active else 0,
        created_at=now,
        updated_at=now,
    )
    rules_repo.set_tags(conn, rule_id, body.tags)
    rules_repo.set_characters(conn, rule_id, body.character_ids)

    row = rules_repo.get(conn, rule_id)
    assert row is not None
    return _to_response(conn, row)


@router.get("/{rule_id}", response_model=RuleResponse)
def get_rule(
    project_uuid: str,
    rule_id: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> RuleResponse:
    _load_project_or_404(project_uuid)
    row = rules_repo.get(conn, rule_id)
    if row is None or row["project_uuid"] != project_uuid:
        raise HTTPException(status_code=404, detail=f"Rule {rule_id} not found")
    return _to_response(conn, row)


@router.patch("/{rule_id}", response_model=RuleResponse)
def update_rule(
    project_uuid: str,
    rule_id: str,
    body: RuleUpdateRequest,
    conn: sqlite3.Connection = Depends(get_db),
) -> RuleResponse:
    _load_project_or_404(project_uuid)
    row = rules_repo.get(conn, rule_id)
    if row is None or row["project_uuid"] != project_uuid:
        raise HTTPException(status_code=404, detail=f"Rule {rule_id} not found")
    if body.category is not None:
        _validate_category(body.category)
    if body.scope is not None:
        _validate_scope(body.scope)
    if body.character_ids is not None:
        for cid in body.character_ids:
            _ensure_character_exists(conn, project_uuid, cid)

    rules_repo.update(
        conn,
        rule_id,
        title=body.title,
        description=body.description,
        category=body.category,
        scope=body.scope,
        scope_uuid=body.scope_uuid,
        consequence=body.consequence,
        status_note=body.status_note,
        exception_of=body.exception_of,
        active=(1 if body.active else 0) if body.active is not None else None,
        clear_scope_uuid=body.clear_scope_uuid,
        clear_exception_of=body.clear_exception_of,
        updated_at=_now_iso(),
    )
    if body.tags is not None:
        rules_repo.set_tags(conn, rule_id, body.tags)
    if body.character_ids is not None:
        rules_repo.set_characters(conn, rule_id, body.character_ids)

    row = rules_repo.get(conn, rule_id)
    assert row is not None
    return _to_response(conn, row)


@router.delete("/{rule_id}", status_code=204)
def delete_rule(
    project_uuid: str,
    rule_id: str,
    conn: sqlite3.Connection = Depends(get_db),
) -> None:
    _load_project_or_404(project_uuid)
    row = rules_repo.get(conn, rule_id)
    if row is None or row["project_uuid"] != project_uuid:
        raise HTTPException(status_code=404, detail=f"Rule {rule_id} not found")
    rules_repo.delete(conn, rule_id)