from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.user_llm_config import UserLLMConfig
from app.schemas.common import UserLLMConfigResponse, UserLLMConfigUpdate

router = APIRouter()


@router.get("/me", response_model=UserLLMConfigResponse)
async def get_my_llm_config(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserLLMConfigResponse:
    result = await db.execute(
        select(UserLLMConfig).where(UserLLMConfig.user_id == current_user.id)
    )
    config = result.scalar_one_or_none()

    if config is None:
        return UserLLMConfigResponse(
            api_base_url=settings.LLM_API_BASE_URL,
            model_name=settings.LLM_MODEL_NAME,
            max_tokens=settings.LLM_MAX_TOKENS,
            temperature=settings.LLM_TEMPERATURE,
            has_api_key=False,
            uses_default=True,
        )

    return UserLLMConfigResponse(
        api_base_url=config.api_base_url or settings.LLM_API_BASE_URL,
        model_name=config.model_name or settings.LLM_MODEL_NAME,
        max_tokens=config.max_tokens or settings.LLM_MAX_TOKENS,
        temperature=config.temperature if config.temperature is not None else settings.LLM_TEMPERATURE,
        has_api_key=bool(config.api_key),
        uses_default=False,
    )


@router.put("/me", response_model=UserLLMConfigResponse)
async def update_my_llm_config(
    payload: UserLLMConfigUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserLLMConfigResponse:
    result = await db.execute(
        select(UserLLMConfig).where(UserLLMConfig.user_id == current_user.id)
    )
    config = result.scalar_one_or_none()

    if config is None:
        config = UserLLMConfig(user_id=current_user.id)
        db.add(config)

    if payload.api_base_url is not None:
        config.api_base_url = payload.api_base_url
    if payload.model_name is not None:
        config.model_name = payload.model_name
    if payload.max_tokens is not None:
        config.max_tokens = payload.max_tokens
    if payload.temperature is not None:
        config.temperature = payload.temperature
    if payload.api_key is not None:
        config.api_key = payload.api_key

    await db.commit()
    await db.refresh(config)

    return UserLLMConfigResponse(
        api_base_url=config.api_base_url or settings.LLM_API_BASE_URL,
        model_name=config.model_name or settings.LLM_MODEL_NAME,
        max_tokens=config.max_tokens or settings.LLM_MAX_TOKENS,
        temperature=config.temperature if config.temperature is not None else settings.LLM_TEMPERATURE,
        has_api_key=bool(config.api_key),
        uses_default=False,
    )


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
async def reset_my_llm_config(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    result = await db.execute(
        select(UserLLMConfig).where(UserLLMConfig.user_id == current_user.id)
    )
    config = result.scalar_one_or_none()
    if config is not None:
        await db.delete(config)
        await db.commit()
