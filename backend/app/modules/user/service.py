from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List, Optional
from uuid import UUID
from app.models import User, UserRole
from app.modules.auth.service import get_user_by_username, get_user_by_email, hash_password
from app.modules.device.service import assign_devices_to_owner
from fastapi import HTTPException


async def get_all_users(db: AsyncSession) -> List[User]:
    result = await db.execute(select(User).order_by(User.created_at.desc()))
    return list(result.scalars().all())


async def create_user_by_admin(
    db: AsyncSession,
    username: str,
    email: str,
    password: str,
    device_ids: List[UUID],
) -> User:
    existing = await get_user_by_username(db, username)
    if existing:
        raise HTTPException(status_code=400, detail="Username already exists")

    existing_email = await get_user_by_email(db, email)
    if existing_email:
        raise HTTPException(status_code=400, detail="Email already exists")

    user = User(
        username=username,
        email=email,
        hashed_password=hash_password(password),
        role=UserRole.user,
        is_active=True,
    )
    db.add(user)
    await db.flush()

    if device_ids:
        assigned_devices = await assign_devices_to_owner(db, user.id, device_ids)
        if len(assigned_devices) != len(device_ids):
            raise HTTPException(status_code=400, detail="Some selected devices do not exist")

    await db.refresh(user)
    return user


async def update_user(db: AsyncSession, user_id: UUID, data: dict) -> Optional[User]:
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        return None
    for key, value in data.items():
        if value is not None:
            setattr(user, key, value)
    await db.flush()
    await db.refresh(user)
    return user


async def delete_user(db: AsyncSession, user_id: UUID) -> bool:
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        return False
    await db.delete(user)
    await db.flush()
    return True
