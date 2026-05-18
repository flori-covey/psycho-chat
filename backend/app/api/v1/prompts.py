from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import get_current_admin
from app.models.prompt_template import PromptTemplate
from app.schemas.common import PaginatedResponse, PromptTemplateCreate, PromptTemplateResponse, PromptTemplateUpdate

router = APIRouter()


@router.get("/", response_model=PaginatedResponse[PromptTemplateResponse])
async def list_prompts(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
) -> PaginatedResponse[PromptTemplateResponse]:
    count_result = await db.execute(select(func.count(PromptTemplate.id)))
    total = count_result.scalar() or 0
    result = await db.execute(
        select(PromptTemplate)
        .order_by(PromptTemplate.updated_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    items = result.scalars().all()
    return PaginatedResponse(
        items=[PromptTemplateResponse.model_validate(item) for item in items],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.post("/", response_model=PromptTemplateResponse, status_code=status.HTTP_201_CREATED)
async def create_prompt(
    payload: PromptTemplateCreate,
    _: object = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> PromptTemplateResponse:
    prompt = PromptTemplate(**payload.model_dump())
    db.add(prompt)
    await db.commit()
    await db.refresh(prompt)
    return PromptTemplateResponse.model_validate(prompt)


@router.patch("/{template_id}", response_model=PromptTemplateResponse)
async def update_prompt(
    template_id: str,
    payload: PromptTemplateUpdate,
    _: object = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> PromptTemplateResponse:
    result = await db.execute(select(PromptTemplate).where(PromptTemplate.id == template_id))
    prompt = result.scalar_one_or_none()
    if prompt is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prompt template not found")

    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(prompt, key, value)

    await db.commit()
    await db.refresh(prompt)
    return PromptTemplateResponse.model_validate(prompt)


@router.delete("/{template_id}", status_code=status.HTTP_204_NO_CONTENT)
async def deactivate_prompt(
    template_id: str,
    _: object = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> None:
    result = await db.execute(select(PromptTemplate).where(PromptTemplate.id == template_id))
    prompt = result.scalar_one_or_none()
    if prompt is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prompt template not found")
    prompt.is_active = False
    await db.commit()
