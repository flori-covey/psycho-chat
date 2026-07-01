import json
import time
from collections.abc import AsyncGenerator

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.database import get_db
from app.dependencies import get_current_user
from app.models.session import Session
from app.models.skill_config import SkillConfig
from app.models.user import User
from app.models.user_llm_config import UserLLMConfig
from app.schemas.message import ChatRequest, MessageResponse
from app.services.chat_service import (
    build_llm_messages,
    get_conversation_history,
    log_llm_request,
    save_message,
    stream_chat_completion,
)

router = APIRouter()


async def _get_session_and_skill(db: AsyncSession, session_id: str, user_id: str) -> tuple[Session, SkillConfig]:
    session_result = await db.execute(
        select(Session).where(Session.id == session_id, Session.user_id == user_id, Session.is_archived.is_(False))
    )
    session = session_result.scalar_one_or_none()
    if session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")

    skill_result = await db.execute(
        select(SkillConfig).where(SkillConfig.mode_name == session.skill_mode, SkillConfig.is_active.is_(True))
    )
    skill = skill_result.scalar_one_or_none()
    if skill is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Skill mode not available")

    return session, skill


async def _get_user_llm_overrides(db: AsyncSession, user_id) -> tuple[str | None, str | None]:
    result = await db.execute(select(UserLLMConfig).where(UserLLMConfig.user_id == user_id))
    config = result.scalar_one_or_none()
    if config and config.api_key:
        return config.api_base_url, config.api_key
    return None, None


@router.post("/{session_id}/chat", response_model=MessageResponse)
async def chat_once(
    session_id: str,
    payload: ChatRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> MessageResponse:
    session, skill = await _get_session_and_skill(db, session_id, str(current_user.id))
    user_message = await save_message(db, session.id, "user", payload.content)
    history = await get_conversation_history(db, session.id)
    llm_messages = build_llm_messages(skill.system_prompt, history[:-1], payload.content)
    user_base_url, user_api_key = await _get_user_llm_overrides(db, current_user.id)

    started_at = time.perf_counter()
    chunks = []
    status_value = "success"
    error_message = None

    try:
        async for chunk in stream_chat_completion(
            llm_messages, session.model_config_json or {},
            api_base_url=user_base_url, api_key=user_api_key,
        ):
            chunks.append(chunk)
        assistant_text = "".join(chunks).strip()
        assistant_message = await save_message(db, session.id, "assistant",  assistant_text)
    except Exception as exc:
        status_value = "failed"
        error_message = str(exc)
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="LLM request failed") from exc
    finally:
        latency_ms = (time.perf_counter() - started_at) * 1000
        await log_llm_request(
            db=db,
            user_id=current_user.id,
            session_id=session.id,
            model_name=session.model_config_json.get("model_name", settings.LLM_MODEL_NAME),
            prompt_tokens=0,
            completion_tokens=0,
            latency_ms=latency_ms,
            status=status_value,
            error=error_message,
        )

    return MessageResponse.model_validate(assistant_message)


@router.post("/{session_id}/chat/stream")
async def chat_stream(
    session_id: str,
    payload: ChatRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> StreamingResponse:
    session, skill = await _get_session_and_skill(db, session_id, str(current_user.id))
    await save_message(db, session.id, "user", payload.content)
    history = await get_conversation_history(db, session.id)
    llm_messages = build_llm_messages(skill.system_prompt, history[:-1], payload.content)
    user_base_url, user_api_key = await _get_user_llm_overrides(db, current_user.id)

    async def event_generator() -> AsyncGenerator[str, None]:
        started_at = time.perf_counter()
        collected_chunks: list[str] = []
        status_value = "success"
        error_message = None

        try:
            async for chunk in stream_chat_completion(
                llm_messages, session.model_config_json or {},
                api_base_url=user_base_url, api_key=user_api_key,
            ):
                collected_chunks.append(chunk)
                yield f"data: {json.dumps({'chunk': chunk, 'done': False}, ensure_ascii=False)}\n\n"

            assistant_text = "".join(collected_chunks).strip()
            assistant_message = await save_message(db, session.id, "assistant", assistant_text)
            yield f"data: {json.dumps({'chunk': '', 'done': True, 'message_id': str(assistant_message.id)}, ensure_ascii=False)}\n\n"
        except Exception as exc:
            status_value = "failed"
            error_message = str(exc)
            yield f"data: {json.dumps({'chunk': '', 'done': True, 'error': 'stream_failed', 'error_message': error_message}, ensure_ascii=False)}\n\n"
        finally:
            latency_ms = (time.perf_counter() - started_at) * 1000
            await log_llm_request(
                db=db,
                user_id=current_user.id,
                session_id=session.id,
                model_name=session.model_config_json.get("model_name", settings.LLM_MODEL_NAME),
                prompt_tokens=0,
                completion_tokens=0,
                latency_ms=latency_ms,
                status=status_value,
                error=error_message,
            )

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "Connection": "keep-alive"},
    )
