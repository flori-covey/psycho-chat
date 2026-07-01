import json
import time
from collections.abc import AsyncGenerator
from typing import Any

import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models.llm_request_log import LLMRequestLog
from app.models.message import Message, MessageRole


async def get_conversation_history(db: AsyncSession, session_id: str, limit: int = 20) -> list[Message]:
    result = await db.execute(
        select(Message)
        .where(Message.session_id == session_id)
        .order_by(Message.created_at.desc())
        .limit(limit)
    )
    return list(reversed(result.scalars().all()))


async def save_message(db: AsyncSession, session_id: str, role: str, content: str) -> Message:
    message = Message(session_id=session_id, role=MessageRole(role), content=content)
    db.add(message)
    await db.commit()
    await db.refresh(message)
    return message


def build_llm_messages(system_prompt: str, history: list[Message], user_message: str) -> list[dict[str, str]]:
    messages = [{"role": "system", "content": system_prompt}]
    for item in history:
        messages.append({"role": item.role.value, "content": item.content})
    messages.append({"role": "user", "content": user_message})
    return messages


async def stream_chat_completion(
    messages: list[dict[str, str]],
    model_config: dict[str, Any],
    api_base_url: str | None = None,
    api_key: str | None = None,
) -> AsyncGenerator[str, None]:
    model_name = model_config.get("model_name", settings.LLM_MODEL_NAME)
    max_tokens = model_config.get("max_tokens", settings.LLM_MAX_TOKENS)
    temperature = model_config.get("temperature", settings.LLM_TEMPERATURE)

    base_url = api_base_url or settings.LLM_API_BASE_URL
    auth_key = api_key or settings.LLM_API_KEY

    headers = {
        "Authorization": f"Bearer {auth_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": model_name,
        "messages": messages,
        "max_tokens": max_tokens,
        "temperature": temperature,
        "stream": True,
    }

    async with httpx.AsyncClient(timeout=settings.LLM_REQUEST_TIMEOUT) as client:
        async with client.stream(
            "POST",
            f"{base_url}/chat/completions",
            headers=headers,
            json=payload,
        ) as response:
            response.raise_for_status()
            async for line in response.aiter_lines():
                if not line or not line.startswith("data: "):
                    continue
                data = line[6:]
                if data == "[DONE]":
                    break
                try:
                    parsed = json.loads(data)
                    delta = parsed["choices"][0]["delta"]
                    content = delta.get("content", "")
                    if content:
                        yield content
                except (KeyError, json.JSONDecodeError, IndexError):
                    continue


async def log_llm_request(
    db: AsyncSession,
    user_id: str,
    session_id: str | None,
    model_name: str,
    prompt_tokens: int,
    completion_tokens: int,
    latency_ms: float,
    status: str,
    error: str | None,
) -> LLMRequestLog:
    log = LLMRequestLog(
        user_id=user_id,
        session_id=session_id,
        model_name=model_name,
        prompt_tokens=prompt_tokens,
        completion_tokens=completion_tokens,
        total_tokens=prompt_tokens + completion_tokens,
        latency_ms=latency_ms,
        status=status,
        error_message=error,
    )
    db.add(log)
    await db.commit()
    await db.refresh(log)
    return log
