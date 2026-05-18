from fastapi import HTTPException, Request, status
from starlette.middleware.base import BaseHTTPMiddleware

from app.config import settings
from app.utils.redis import RedisManager


class RateLimitMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        if request.url.path in {"/health", "/docs", "/openapi.json"}:
            return await call_next(request)

        client_ip = request.client.host if request.client else "unknown"
        redis_manager = RedisManager()
        key = f"rate_limit:{client_ip}"
        current = await redis_manager.increment(key, ex=settings.RATE_LIMIT_WINDOW)
        await redis_manager.close()

        if current > settings.RATE_LIMIT_REQUESTS:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Rate limit exceeded",
            )

        return await call_next(request)
