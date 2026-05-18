from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from app.models.message import MessageRole


class MessageCreate(BaseModel):
    content: str


class ChatRequest(BaseModel):
    content: str
    stream: bool = True


class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    session_id: UUID
    role: MessageRole
    content: str
    token_count: int | None = None
    metadata_json: dict[str, Any] | None = None
    created_at: datetime


class ChatChunkResponse(BaseModel):
    chunk: str
    done: bool = False
    message_id: str | None = None
