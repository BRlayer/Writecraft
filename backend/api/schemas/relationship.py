"""Schemas for relationships."""

from pydantic import BaseModel, ConfigDict

KINDS = ("family", "friend", "enemy", "romantic", "mentor", "rival", "other")


class RelationshipCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    from_character_id: str
    to_character_id: str
    kind: str = "other"
    description: str = ""
    bidirectional: bool = False


class RelationshipUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    kind: str | None = None
    description: str | None = None
    bidirectional: bool | None = None


class RelationshipResponse(BaseModel):
    id: str
    project_uuid: str
    from_character_id: str
    to_character_id: str
    kind: str
    description: str
    bidirectional: int
    created_at: str
    updated_at: str