from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List
from app.database import get_db
from app.models import User, Device
from app.modules.auth.service import get_current_user
from app.modules.command.schemas import CommandCreate, CommandOut
from app.modules.command import service as command_service
from app.modules.device import service as device_service
from app.modules.mqtt.client import mqtt_publish
from app.modules.log.service import add_log
import json

router = APIRouter(prefix="/api/commands", tags=["commands"])


@router.post("/", response_model=CommandOut)
async def send_command(
    payload: CommandCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not await device_service.user_can_access_device(db, current_user, payload.device_id):
        raise HTTPException(status_code=403, detail="Access denied")
    device = await device_service.get_device_by_device_id(db, payload.device_id)
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")

    cmd = await command_service.create_command(db, payload.device_id, payload.command)

    topic = f"iot/{device.product.product_key}/{payload.device_id}/down"
    mqtt_msg = json.dumps({
        "device_id": payload.device_id,
        "command_id": str(cmd.id),
        "data": payload.command,
    })
    mqtt_publish(topic, mqtt_msg)

    await add_log(db, "command", payload.device_id, str(current_user.id), {
        "action": "send_command",
        "command": payload.command,
        "command_id": str(cmd.id),
    })

    return cmd


@router.get("/{device_id}", response_model=List[CommandOut])
async def get_commands(
    device_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not await device_service.user_can_access_device(db, current_user, device_id):
        raise HTTPException(status_code=403, detail="Access denied")
    return await command_service.get_commands_by_device(db, device_id)
