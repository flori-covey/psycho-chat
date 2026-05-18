from fastapi import APIRouter, Depends

from app.config import settings
from app.dependencies import get_current_admin
from app.schemas.common import ModelConfigResponse, ModelConfigUpdate
from app.utils.redis import RedisManager, get_redis_client

router = APIRouter()


@router.get("/", response_model=ModelConfigResponse)
async def get_model_config(redis_manager: RedisManager = Depends(get_redis_client)) -> ModelConfigResponse:
    model_name = await redis_manager.get("model_config:model_name") or settings.LLM_MODEL_NAME
    max_tokens = int(await redis_manager.get("model_config:max_tokens") or settings.LLM_MAX_TOKENS)
    temperature = float(await redis_manager.get("model_config:temperature") or settings.LLM_TEMPERATURE)
    return ModelConfigResponse(model_name=model_name, max_tokens=max_tokens, temperature=temperature)


@router.put("/", response_model=ModelConfigResponse)
async def update_model_config(
    payload: ModelConfigUpdate,
    _: object = Depends(get_current_admin),
    redis_manager: RedisManager = Depends(get_redis_client),
) -> ModelConfigResponse:
    await redis_manager.set("model_config:model_name", payload.model_name)
    await redis_manager.set("model_config:max_tokens", payload.max_tokens)
    await redis_manager.set("model_config:temperature", payload.temperature)
    return ModelConfigResponse(**payload.model_dump())
