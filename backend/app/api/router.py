from fastapi import APIRouter

from app.api.v1 import admin, auth, chat, messages, models_config, prompts, sessions, skills, user_llm_config, vrm

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(sessions.router, prefix="/sessions", tags=["sessions"])
api_router.include_router(messages.router, prefix="/sessions", tags=["messages"])
api_router.include_router(chat.router, prefix="/chat", tags=["chat"])
api_router.include_router(skills.router, prefix="/skills", tags=["skills"])
api_router.include_router(prompts.router, prefix="/prompts", tags=["prompts"])
api_router.include_router(vrm.router, prefix="/vrm", tags=["vrm"])
api_router.include_router(models_config.router, prefix="/models", tags=["models"])
api_router.include_router(user_llm_config.router, prefix="/models", tags=["user_llm_config"])
api_router.include_router(admin.router, prefix="/admin", tags=["admin"])
