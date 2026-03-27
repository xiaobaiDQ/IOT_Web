from pydantic import BaseModel
from typing import Optional, List
from uuid import UUID
from datetime import datetime


class UserCreateByAdmin(BaseModel):
    username: str
    email: str
    password: str
    device_ids: List[UUID] = []


class UserUpdate(BaseModel):
    email: Optional[str] = None
    is_active: Optional[bool] = None
    role: Optional[str] = None


class UserOut(BaseModel):
    id: UUID
    username: str
    email: str
    role: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True
