from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import get_current_admin
from app.models.skill_config import SkillConfig
from app.schemas.skill import SkillConfigCreate, SkillConfigUpdate, SkillModeResponse

router = APIRouter()


@router.get("/", response_model=list[SkillModeResponse])
async def list_skills(db: AsyncSession = Depends(get_db)) -> list[SkillModeResponse]:
    result = await db.execute(select(SkillConfig).where(SkillConfig.is_active.is_(True)).order_by(SkillConfig.created_at.asc()))
    skills = result.scalars().all()
    return [SkillModeResponse.model_validate(skill, from_attributes=True) for skill in skills]


@router.get("/{mode_name}", response_model=SkillModeResponse)
async def get_skill(mode_name: str, db: AsyncSession = Depends(get_db)) -> SkillModeResponse:
    result = await db.execute(select(SkillConfig).where(SkillConfig.mode_name == mode_name))
    skill = result.scalar_one_or_none()
    if skill is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Skill config not found")
    return SkillModeResponse.model_validate(skill, from_attributes=True)


@router.post("/", response_model=SkillModeResponse, status_code=status.HTTP_201_CREATED)
async def create_skill(
    payload: SkillConfigCreate,
    _: object = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> SkillModeResponse:
    skill = SkillConfig(**payload.model_dump())
    db.add(skill)
    await db.commit()
    await db.refresh(skill)
    return SkillModeResponse.model_validate(skill, from_attributes=True)


@router.patch("/{mode_name}", response_model=SkillModeResponse)
async def update_skill(
    mode_name: str,
    payload: SkillConfigUpdate,
    _: object = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> SkillModeResponse:
    result = await db.execute(select(SkillConfig).where(SkillConfig.mode_name == mode_name))
    skill = result.scalar_one_or_none()
    if skill is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Skill config not found")

    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(skill, key, value)

    await db.commit()
    await db.refresh(skill)
    return SkillModeResponse.model_validate(skill, from_attributes=True)
