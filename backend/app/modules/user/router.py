from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List
from uuid import UUID
from app.database import get_db
from app.models import User, UserRole
from app.modules.auth.service import get_admin_user
from app.modules.user.schemas import UserCreateByAdmin, UserOut, UserUpdate
from app.modules.user import service

router = APIRouter(prefix="/api/users", tags=["users"])


@router.post("/", response_model=UserOut)
async def create_user(
    payload: UserCreateByAdmin,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    user = await service.create_user_by_admin(
        db,
        payload.username,
        payload.email,
        payload.password,
        payload.device_ids,
    )
    return user


@router.get("/", response_model=List[UserOut])
async def list_users(db: AsyncSession = Depends(get_db), _: User = Depends(get_admin_user)):
    return await service.get_all_users(db)


@router.put("/{user_id}", response_model=UserOut)
async def update_user(
    user_id: UUID,
    payload: UserUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    data = payload.model_dump(exclude_unset=True)
    if user_id == current_user.id:
        if data.get("role") and data.get("role") != UserRole.admin.value:
            raise HTTPException(status_code=400, detail="Cannot change your own admin role")
        if data.get("is_active") is False:
            raise HTTPException(status_code=400, detail="Cannot disable your own account")
    user = await service.update_user(db, user_id, data)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/{user_id}")
async def delete_user(
    user_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot delete your own account")
    ok = await service.delete_user(db, user_id)
    if not ok:
        raise HTTPException(status_code=404, detail="User not found")
    return {"detail": "User deleted"}
