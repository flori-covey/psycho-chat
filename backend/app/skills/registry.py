from dataclasses import dataclass
from typing import Any


@dataclass
class SkillDefinition:
    mode_name: str
    display_name: str
    description: str
    system_prompt: str
    parameters: dict[str, Any]


class SkillRegistry:
    def __init__(self) -> None:
        self._skills: dict[str, SkillDefinition] = {}

    def register(self, skill: SkillDefinition) -> None:
        self._skills[skill.mode_name] = skill

    def get(self, mode_name: str) -> SkillDefinition | None:
        return self._skills.get(mode_name)

    def list_all(self) -> list[SkillDefinition]:
        return list(self._skills.values())
