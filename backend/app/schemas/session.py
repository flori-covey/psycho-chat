from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class SessionCreate(BaseModel):
    title: str | None = None
    skill_mode: str = "default"


class SessionUpdate(BaseModel):
    title: str | None = None
    skill_mode: str | None = None
    is_archived: bool | None = None


class SessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    title: str
    skill_mode: str
    model_config_json: dict[str, Any]
    is_archived: bool
    created_at: datetime
    updated_at: datetime
    message_count: int | None = None
