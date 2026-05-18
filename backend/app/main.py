from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.middleware.rate_limit import RateLimitMiddleware
from app.middleware.request_log import RequestLogMiddleware
from sqlalchemy import select

from app.api.router import api_router
from app.config import settings
from app.database import AsyncSessionLocal
from app.models.skill_config import SkillConfig
from app.utils.redis import RedisManager

DEFAULT_SYSTEM_PROMPT = "You are a helpful AI assistant. Be clear, grounded, and useful."
PSYCHOANALYTIC_SYSTEM_PROMPT = "You are in psychoanalytic conversation mode. Your style should emphasize exploration, clarification, reflection, association, and gentle pattern recognition. Avoid medical diagnosis. Avoid absolute conclusions. Maintain a warm, restrained, non-authoritative tone. When the user expresses self-harm, suicide, violence, or other high-risk content, switch immediately to a safe, supportive, grounding response style and encourage contacting local emergency or crisis resources."


async def seed_default_skills() -> None:
    async with AsyncSessionLocal() as db:
        existing = await db.execute(select(SkillConfig.mode_name))
        modes = set(existing.scalars().all())

        if "default" not in modes:
            db.add(
                SkillConfig(
                    mode_name="default",
                    display_name="Default",
                    description="Standard helpful assistant mode",
                    system_prompt=DEFAULT_SYSTEM_PROMPT,
                    parameters_json={"safety_fallback": True},
                )
            )

        if "psychoanalytic" not in modes:
            db.add(
                SkillConfig(
                    mode_name="psychoanalytic",
                    display_name="Psychoanalytic Mode",
                    description="Exploratory, reflective, non-diagnostic dialogue mode",
                    system_prompt=PSYCHOANALYTIC_SYSTEM_PROMPT,
                    parameters_json={
                        "style": ["exploration", "clarification", "reflection", "association", "pattern-recognition"],
                        "safety_fallback": True,
                    },
                )
            )

        await db.commit()


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.redis = RedisManager()
    await seed_default_skills()
    yield
    await app.state.redis.close()


app = FastAPI(
    title="psycho-chat API",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(RequestLogMiddleware)
app.add_middleware(RateLimitMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix="/api/v1")


@app.get("/health")
async def health_check() -> dict[str, str]:
    return {"status": "ok"}
