from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from typing import List, Optional
from uuid import UUID
from app.models import Command, CommandStatus


async def create_command(db: AsyncSession, device_id: str, command: dict) -> Command:
    cmd = Command(device_id=device_id, command=command)
    db.add(cmd)
    await db.flush()
    await db.refresh(cmd)
    return cmd


async def get_commands_by_device(db: AsyncSession, device_id: str, limit: int = 50) -> List[Command]:
    result = await db.execute(
        select(Command)
        .where(Command.device_id == device_id)
        .order_by(desc(Command.created_at))
        .limit(limit)
    )
    return list(result.scalars().all())


async def update_command_status(
    db: AsyncSession,
    command_id: UUID,
    status: CommandStatus,
    response: Optional[dict] = None,
) -> Optional[Command]:
    result = await db.execute(select(Command).where(Command.id == command_id))
    cmd = result.scalar_one_or_none()
    if cmd:
        cmd.status = status
        if response:
            cmd.response = response
        await db.flush()
        await db.refresh(cmd)
    return cmd


async def update_latest_pending_command(
    db: AsyncSession,
    device_id: str,
    status: CommandStatus,
    response: Optional[dict] = None,
) -> Optional[Command]:
    result = await db.execute(
        select(Command)
        .where(Command.device_id == device_id, Command.status == CommandStatus.pending)
        .order_by(Command.created_at.desc())
        .limit(1)
    )
    cmd = result.scalar_one_or_none()
    if cmd:
        cmd.status = status
        if response:
            cmd.response = response
        await db.flush()
        await db.refresh(cmd)
    return cmd
