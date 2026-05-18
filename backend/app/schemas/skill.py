from typing import Any

from pydantic import BaseModel


class SkillModeResponse(BaseModel):
    mode_name: str
    display_name: str
    description: str
    is_active: bool


class SkillConfigCreate(BaseModel):
    mode_name: str
    display_name: str
    description: str
    system_prompt: str
    parameters_json: dict[str, Any] | None = None


class SkillConfigUpdate(BaseModel):
    display_name: str | None = None
    description: str | None = None
    system_prompt: str | None = None
    parameters_json: dict[str, Any] | None = None
    is_active: bool | None = None
