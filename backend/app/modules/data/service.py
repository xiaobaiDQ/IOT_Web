from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from typing import List, Optional
from datetime import datetime, timedelta, timezone
from app.models import DeviceData


async def save_device_data(db: AsyncSession, device_id: str, data: dict) -> DeviceData:
    record = DeviceData(device_id=device_id, data=data)
    db.add(record)
    await db.flush()
    await db.refresh(record)
    return record


async def get_device_data(
    db: AsyncSession,
    device_id: str,
    limit: int = 100,
    offset: int = 0,
) -> List[DeviceData]:
    result = await db.execute(
        select(DeviceData)
        .where(DeviceData.device_id == device_id)
        .order_by(desc(DeviceData.created_at))
        .limit(limit)
        .offset(offset)
    )
    return list(result.scalars().all())


async def get_chart_data(
    db: AsyncSession,
    device_id: str,
    key: str,
    hours: int = 24,
    limit: int = 200,
) -> List[dict]:
    since = datetime.utcnow() - timedelta(hours=hours)
    result = await db.execute(
        select(DeviceData)
        .where(DeviceData.device_id == device_id, DeviceData.created_at >= since)
        .order_by(DeviceData.created_at.asc())
        .limit(limit)
    )
    records = result.scalars().all()
    points = []
    for r in records:
        value = r.data.get(key)
        if value is not None:
            points.append({
                "timestamp": r.created_at.replace(tzinfo=timezone.utc).isoformat(),
                "value": value,
            })
    return points
