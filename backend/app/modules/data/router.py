from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List
from app.database import get_db
from app.models import User
from app.modules.auth.service import get_current_user
from app.modules.data.schemas import DeviceDataOut, ChartDataResponse, ChartDataPoint
from app.modules.data import service

router = APIRouter(prefix="/api/data", tags=["data"])


@router.get("/{device_id}", response_model=List[DeviceDataOut])
async def get_device_data(
    device_id: str,
    limit: int = Query(100, le=1000),
    offset: int = Query(0),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    return await service.get_device_data(db, device_id, limit, offset)


@router.get("/{device_id}/chart/{key}", response_model=ChartDataResponse)
async def get_chart_data(
    device_id: str,
    key: str,
    hours: int = Query(24, le=168),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    points = await service.get_chart_data(db, device_id, key, hours)
    return ChartDataResponse(
        key=key,
        name=key,
        data=[ChartDataPoint(**p) for p in points],
    )
