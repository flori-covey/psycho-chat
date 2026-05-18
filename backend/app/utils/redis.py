from typing import Any

import redis.asyncio as redis

from app.config import settings


class RedisManager:
    def __init__(self, url: str | None = None):
        self.url = url or settings.REDIS_URL
        self.client = redis.from_url(self.url, decode_responses=True)

    async def get(self, key: str) -> str | None:
        return await self.client.get(key)

    async def set(self, key: str, value: Any, ex: int | None = None) -> bool:
        return bool(await self.client.set(key, value, ex=ex))

    async def delete(self, key: str) -> int:
        return await self.client.delete(key)

    async def increment(self, key: str, ex: int | None = None) -> int:
        value = await self.client.incr(key)
        if ex:
            await self.client.expire(key, ex)
        return value

    async def get_with_ttl(self, key: str) -> tuple[str | None, int]:
        value = await self.client.get(key)
        ttl = await self.client.ttl(key)
        return value, ttl

    async def close(self) -> None:
        await self.client.aclose()


async def get_redis_client() -> RedisManager:
    return RedisManager()
