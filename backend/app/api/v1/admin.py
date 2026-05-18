from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import get_current_admin
from app.models.job_task import JobTask
from app.models.llm_request_log import LLMRequestLog
from app.models.message import Message
from app.models.session import Session
from app.models.user import User
from app.schemas.common import JobTaskResponse, PaginatedResponse

router = APIRouter()


@router.get("/stats")
async def get_stats(
    _: object = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> dict:
    user_count = (await db.execute(select(func.count(User.id)))).scalar() or 0
    session_count = (await db.execute(select(func.count(Session.id)))).scalar() or 0
    message_count = (await db.execute(select(func.count(Message.id)))).scalar() or 0
    return {
        "users": user_count,
        "sessions": session_count,
        "messages": message_count,
    }


@router.get("/logs")
async def get_logs(
    status_filter: str | None = Query(None, alias="status"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    _: object = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> dict:
    query = select(LLMRequestLog)
    count_query = select(func.count(LLMRequestLog.id))

    if status_filter:
        query = query.where(LLMRequestLog.status == status_filter)
        count_query = count_query.where(LLMRequestLog.status == status_filter)

    total = (await db.execute(count_query)).scalar() or 0
    logs = (
        await db.execute(
            query.order_by(LLMRequestLog.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
        )
    ).scalars().all()

    return {
        "items": [
            {
                "id": str(log.id),
                "user_id": str(log.user_id),
                "session_id": str(log.session_id) if log.session_id else None,
                "model_name": log.model_name,
                "status": log.status,
                "latency_ms": log.latency_ms,
                "total_tokens": log.total_tokens,
                "created_at": log.created_at.isoformat(),
            }
            for log in logs
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get("/tasks", response_model=PaginatedResponse[JobTaskResponse])
async def list_tasks(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    _: object = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> PaginatedResponse[JobTaskResponse]:
    total = (await db.execute(select(func.count(JobTask.id)))).scalar() or 0
    tasks = (
        await db.execute(
            select(JobTask).order_by(JobTask.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
        )
    ).scalars().all()

    return PaginatedResponse(
        items=[JobTaskResponse.model_validate(task) for task in tasks],
        total=total,
        page=page,
        page_size=page_size,
    )
