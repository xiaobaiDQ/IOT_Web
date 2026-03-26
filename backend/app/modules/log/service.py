from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from typing import List, Optional
from uuid import UUID
from app.models import Log, LogType


async def add_log(
    db: AsyncSession,
    log_type: str,
    device_id: Optional[str] = None,
    user_id: Optional[str] = None,
    content: dict = None,
) -> Log:
    log = Log(
        log_type=LogType(log_type),
        device_id=device_id,
        user_id=UUID(user_id) if user_id else None,
        content=content or {},
    )
    db.add(log)
    await db.flush()
    return log


async def get_logs(
    db: AsyncSession,
    log_type: Optional[str] = None,
    device_id: Optional[str] = None,
    limit: int = 100,
    offset: int = 0,
) -> List[Log]:
    query = select(Log).order_by(desc(Log.created_at)).limit(limit).offset(offset)
    if log_type:
        query = query.where(Log.log_type == LogType(log_type))
    if device_id:
        query = query.where(Log.device_id == device_id)
    result = await db.execute(query)
    return list(result.scalars().all())
