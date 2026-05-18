from datetime import datetime, timezone

from app.tasks.celery_app import celery_app


@celery_app.task(name="summarize_session")
def summarize_session(session_id: str) -> dict:
    return {
        "session_id": session_id,
        "status": "completed",
        "summary": "Session summarization placeholder result",
        "completed_at": datetime.now(timezone.utc).isoformat(),
    }


@celery_app.task(name="generate_title")
def generate_title(message: str) -> dict:
    title = (message[:30] + "...") if len(message) > 30 else message
    return {
        "status": "completed",
        "title": title,
        "completed_at": datetime.now(timezone.utc).isoformat(),
    }
