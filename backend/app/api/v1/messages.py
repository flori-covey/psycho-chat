from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import get_current_user
from app.models.message import Message
from app.models.session import Session
from app.models.user import User
from app.schemas.common import PaginatedResponse
from app.schemas.message import MessageResponse

router = APIRouter()


@router.get("/{session_id}/messages", response_model=PaginatedResponse[MessageResponse])
async def list_messages(
    session_id: str,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PaginatedResponse[MessageResponse]:
    session_result = await db.execute(
        select(Session).where(Session.id == session_id, Session.user_id == current_user.id)
    )
    session = session_result.scalar_one_or_none()
    if session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")

    count_result = await db.execute(select(func.count(Message.id)).where(Message.session_id == session.id))
    total = count_result.scalar() or 0

    result = await db.execute(
        select(Message)
        .where(Message.session_id == session.id)
        .order_by(Message.created_at.asc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    messages = result.scalars().all()

    return PaginatedResponse(
        items=[MessageResponse.model_validate(message) for message in messages],
        total=total,
        page=page,
        page_size=page_size,
    )
