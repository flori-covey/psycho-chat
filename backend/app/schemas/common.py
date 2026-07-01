from datetime import datetime
from typing import Any, Generic, TypeVar
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from app.models.job_task import JobStatus

T = TypeVar("T")


class PromptTemplateCreate(BaseModel):
    name: str
    skill_mode: str
    content: str
    version: int = 1


class PromptTemplateUpdate(BaseModel):
    name: str | None = None
    skill_mode: str | None = None
    content: str | None = None
    version: int | None = None
    is_active: bool | None = None


class PromptTemplateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    skill_mode: str
    content: str
    version: int
    is_active: bool
    created_at: datetime
    updated_at: datetime


class VrmAssetCreate(BaseModel):
    name: str
    file_path: str
    description: str
    expressions_json: list[dict[str, Any]] = []
    is_default: bool = False


class VrmAssetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    file_path: str
    description: str
    expressions_json: list[dict[str, Any]]
    is_default: bool
    created_at: datetime


class ModelConfigResponse(BaseModel):
    model_name: str
    max_tokens: int
    temperature: float


class ModelConfigUpdate(BaseModel):
    model_name: str
    max_tokens: int
    temperature: float


class JobTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    task_type: str
    status: JobStatus
    payload_json: dict[str, Any]
    result_json: dict[str, Any] | None = None
    error_message: str | None = None
    created_at: datetime
    started_at: datetime | None = None
    completed_at: datetime | None = None


class UserLLMConfigResponse(BaseModel):
    api_base_url: str | None = None
    model_name: str | None = None
    max_tokens: int | None = None
    temperature: float | None = None
    has_api_key: bool = False
    uses_default: bool = True


class UserLLMConfigUpdate(BaseModel):
    api_base_url: str | None = None
    api_key: str | None = None
    model_name: str | None = None
    max_tokens: int | None = None
    temperature: float | None = None


class PaginatedResponse(BaseModel, Generic[T]):
    items: list[T]
    total: int
    page: int
    page_size: int
