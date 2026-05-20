from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models.message import Message
from app.models.session import Session
from app.models.skill_config import SkillConfig
from app.schemas.session import SessionCreate, SessionUpdate


async def create_session(db: AsyncSession, user_id: str, payload: SessionCreate) -> Session:
    session = Session(
        user_id=user_id,
        title=payload.title or "New Chat",
        skill_mode=payload.skill_mode,
        model_config_json={
            "model_name": settings.LLM_MODEL_NAME,
            "max_tokens": settings.LLM_MAX_TOKENS,
            "temperature": settings.LLM_TEMPERATURE,
        },
    )
    db.add(session)
    await db.commit()
    await db.refresh(session)
    return session


async def get_user_sessions(db: AsyncSession, user_id: str, page: int, page_size: int) -> tuple[list[Session], int]:
    count_result = await db.execute(select(func.count(Session.id)).where(Session.user_id == user_id, Session.is_archived.is_(False)))
    total = count_result.scalar() or 0

    result = await db.execute(
        select(Session)
        .where(Session.user_id == user_id, Session.is_archived.is_(False))
        .order_by(Session.updated_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    sessions = result.scalars().all()

    for session in sessions:
        msg_count = await db.execute(select(func.count(Message.id)).where(Message.session_id == session.id))
        session.message_count = msg_count.scalar() or 0

    return list(sessions), total


async def get_session(db: AsyncSession, session_id: str, user_id: str) -> Session | None:
    result = await db.execute(
        select(Session).where(Session.id == session_id, Session.user_id == user_id, Session.is_archived.is_(False))
    )
    session = result.scalar_one_or_none()
    if session:
        msg_count = await db.execute(select(func.count(Message.id)).where(Message.session_id == session.id))
        session.message_count = msg_count.scalar() or 0
    return session


async def update_session(db: AsyncSession, session_id: str, user_id: str, payload: SessionUpdate) -> Session | None:
    session = await get_session(db, session_id, user_id)
    if session is None:
        return None

    data = payload.model_dump(exclude_unset=True)

    if "skill_mode" in data and data["skill_mode"] is not None:
        skill_result = await db.execute(
            select(SkillConfig).where(
                SkillConfig.mode_name == data["skill_mode"],
                SkillConfig.is_active.is_(True),
            )
        )
        if skill_result.scalar_one_or_none() is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Skill mode '{data['skill_mode']}' not found or not enabled",
            )

    for key, value in data.items():
        setattr(session, key, value)

    await db.commit()
    await db.refresh(session)
    return session


async def archive_session(db: AsyncSession, session_id: str, user_id: str) -> bool:
    session = await get_session(db, session_id, user_id)
    if session is None:
        return False
    session.is_archived = True
    await db.commit()
    return True
