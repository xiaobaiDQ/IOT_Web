from typing import List, Optional
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.models import User
from app.modules.auth.service import get_current_user
from app.modules.alarm.schemas import AlarmLogOut, AlarmRuleCreate, AlarmRuleOut, AlarmTestRequest
from app.modules.alarm import service
from app.modules.device import service as device_service

router = APIRouter(prefix="/api/alarm", tags=["alarm"])


@router.post("/rules", response_model=AlarmRuleOut)
async def create_alarm_rule(
    payload: AlarmRuleCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not await device_service.user_can_access_device(db, current_user, payload.device_id):
        raise HTTPException(status_code=403, detail="Access denied")
    return await service.create_alarm_rule(db, payload)


@router.get("/rules/{device_id}", response_model=List[AlarmRuleOut])
async def get_alarm_rules(
    device_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not await device_service.user_can_access_device(db, current_user, device_id):
        raise HTTPException(status_code=403, detail="Access denied")
    return await service.get_alarm_rules_by_device(db, device_id)


@router.get("/logs", response_model=List[AlarmLogOut])
async def get_alarm_logs(
    device_id: Optional[str] = Query(None),
    limit: int = Query(100, le=500),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if device_id and not await device_service.user_can_access_device(db, current_user, device_id):
        raise HTTPException(status_code=403, detail="Access denied")
    return await service.get_alarm_logs(db, current_user, device_id=device_id, limit=limit, offset=offset)


@router.post("/test", response_model=AlarmLogOut)
async def trigger_alarm_test(
    payload: AlarmTestRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not await device_service.user_can_access_device(db, current_user, payload.device_id):
        raise HTTPException(status_code=403, detail="Access denied")
    return await service.trigger_test_alarm(
        db,
        payload.device_id,
        payload.key,
        payload.value,
        background_tasks,
    )
