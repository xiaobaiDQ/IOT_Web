from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List
from uuid import UUID
from app.database import get_db
from app.models import User
from app.modules.auth.service import get_current_user, get_admin_user
from app.modules.device.schemas import (
    DeviceCreate, DeviceUpdate, DeviceOut, DeviceDetailOut,
    DeviceGroupCreate, DeviceGroupOut,
)
from app.modules.device import service

router = APIRouter(prefix="/api/devices", tags=["devices"])


@router.post("/", response_model=DeviceOut)
async def create_device(
    payload: DeviceCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await service.create_device(db, payload.model_dump(), current_user.id)


@router.get("/", response_model=List[DeviceOut])
async def list_devices(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role.value == "admin":
        return await service.get_all_devices(db)
    return await service.get_devices_by_owner(db, current_user.id)


@router.get("/{device_id}", response_model=DeviceDetailOut)
async def get_device(
    device_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not await service.user_can_access_device(db, current_user, device_id):
        raise HTTPException(status_code=403, detail="Access denied")
    device = await service.get_device_by_device_id(db, device_id)
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    result = DeviceDetailOut.model_validate(device)
    if device.product:
        result.product_name = device.product.name
        result.product_key = device.product.product_key
        result.properties = device.product.properties
        result.actions = device.product.actions
    if device.owner:
        result.owner_name = device.owner.username
    return result


@router.put("/{device_id}", response_model=DeviceOut)
async def update_device(
    device_id: str,
    payload: DeviceUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not await service.user_can_access_device(db, current_user, device_id):
        raise HTTPException(status_code=403, detail="Access denied")
    device = await service.update_device(db, device_id, payload.model_dump(exclude_unset=True))
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    return device


@router.delete("/{device_id}")
async def delete_device(
    device_id: str,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    ok = await service.delete_device(db, device_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Device not found")
    return {"detail": "Device deleted"}


# ===== Device Groups =====
group_router = APIRouter(prefix="/api/device-groups", tags=["device-groups"])


@group_router.post("/", response_model=DeviceGroupOut)
async def create_group(
    payload: DeviceGroupCreate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    return await service.create_group(db, payload.model_dump())


@group_router.get("/", response_model=List[DeviceGroupOut])
async def list_groups(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    return await service.get_all_groups(db)


@group_router.delete("/{group_id}")
async def delete_group(
    group_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    ok = await service.delete_group(db, group_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Group not found")
    return {"detail": "Group deleted"}
