from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from typing import List, Optional
from uuid import UUID
from datetime import datetime, timedelta
from app.models import Device, DeviceGroup, DeviceStatus


async def create_device(db: AsyncSession, data: dict, owner_id: UUID) -> Device:
    device = Device(**data, owner_id=owner_id)
    db.add(device)
    await db.flush()
    await db.refresh(device)
    return device


async def get_devices_by_owner(db: AsyncSession, owner_id: UUID) -> List[Device]:
    result = await db.execute(
        select(Device)
        .where(Device.owner_id == owner_id)
        .options(selectinload(Device.product))
        .order_by(Device.created_at.desc())
    )
    return list(result.scalars().all())


async def get_all_devices(db: AsyncSession) -> List[Device]:
    result = await db.execute(
        select(Device)
        .options(selectinload(Device.product), selectinload(Device.owner))
        .order_by(Device.created_at.desc())
    )
    return list(result.scalars().all())


async def get_device_by_device_id(db: AsyncSession, device_id: str) -> Optional[Device]:
    result = await db.execute(
        select(Device)
        .where(Device.device_id == device_id)
        .options(selectinload(Device.product), selectinload(Device.owner))
    )
    return result.scalar_one_or_none()


async def get_device_by_id(db: AsyncSession, id: UUID) -> Optional[Device]:
    result = await db.execute(
        select(Device)
        .where(Device.id == id)
        .options(selectinload(Device.product), selectinload(Device.owner))
    )
    return result.scalar_one_or_none()


async def get_devices_by_ids(db: AsyncSession, device_ids: List[UUID]) -> List[Device]:
    if not device_ids:
        return []
    result = await db.execute(
        select(Device)
        .where(Device.id.in_(device_ids))
        .options(selectinload(Device.product), selectinload(Device.owner))
    )
    return list(result.scalars().all())


async def assign_devices_to_owner(db: AsyncSession, owner_id: UUID, device_ids: List[UUID]) -> List[Device]:
    devices = await get_devices_by_ids(db, device_ids)
    for device in devices:
        device.owner_id = owner_id
    await db.flush()
    return devices


async def user_can_access_device(db: AsyncSession, user, device_id: str) -> bool:
    if user.role.value == "admin":
        return True
    device = await get_device_by_device_id(db, device_id)
    return bool(device and device.owner_id == user.id)


async def update_device(db: AsyncSession, device_id: str, data: dict) -> Optional[Device]:
    device = await get_device_by_device_id(db, device_id)
    if not device:
        return None
    for key, value in data.items():
        if value is not None:
            setattr(device, key, value)
    await db.flush()
    await db.refresh(device)
    return device


async def update_device_status(db: AsyncSession, device_id: str, status: DeviceStatus):
    device = await get_device_by_device_id(db, device_id)
    if device:
        device.status = status
        if status == DeviceStatus.online:
            device.last_online = datetime.utcnow()
        await db.flush()
    return device


async def mark_stale_devices_offline(db: AsyncSession, timeout_seconds: int) -> List[str]:
    threshold = datetime.utcnow() - timedelta(seconds=timeout_seconds)
    result = await db.execute(
        select(Device).where(
            Device.status == DeviceStatus.online,
            Device.last_online.is_not(None),
            Device.last_online < threshold,
        )
    )
    devices = list(result.scalars().all())
    for device in devices:
        device.status = DeviceStatus.offline
        device.shadow = {}
    if devices:
        await db.flush()
    return [device.device_id for device in devices]


async def clear_device_shadow(db: AsyncSession, device_id: str):
    device = await get_device_by_device_id(db, device_id)
    if device:
        device.shadow = {}
        await db.flush()
    return device


async def update_device_shadow(db: AsyncSession, device_id: str, shadow_data: dict):
    device = await get_device_by_device_id(db, device_id)
    if device:
        current_shadow = {**(device.shadow or {})}
        current_shadow.update(shadow_data)
        device.shadow = current_shadow
        await db.flush()
    return device


async def delete_device(db: AsyncSession, device_id: str) -> bool:
    device = await get_device_by_device_id(db, device_id)
    if not device:
        return False
    await db.delete(device)
    await db.flush()
    return True


# ===== Device Group =====
async def create_group(db: AsyncSession, data: dict) -> DeviceGroup:
    group = DeviceGroup(**data)
    db.add(group)
    await db.flush()
    await db.refresh(group)
    return group


async def get_all_groups(db: AsyncSession) -> List[DeviceGroup]:
    result = await db.execute(select(DeviceGroup).order_by(DeviceGroup.created_at.desc()))
    return list(result.scalars().all())


async def delete_group(db: AsyncSession, group_id: UUID) -> bool:
    result = await db.execute(select(DeviceGroup).where(DeviceGroup.id == group_id))
    group = result.scalar_one_or_none()
    if not group:
        return False
    await db.delete(group)
    await db.flush()
    return True
