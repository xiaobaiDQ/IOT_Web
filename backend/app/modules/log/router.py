from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Optional
from app.database import get_db
from app.models import User
from app.modules.auth.service import get_current_user
from app.modules.log.schemas import LogOut
from app.modules.log import service

router = APIRouter(prefix="/api/logs", tags=["logs"])


@router.get("/", response_model=List[LogOut])
async def get_logs(
    log_type: Optional[str] = Query(None),
    device_id: Optional[str] = Query(None),
    limit: int = Query(100, le=500),
    offset: int = Query(0),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    return await service.get_logs(db, log_type, device_id, limit, offset)
