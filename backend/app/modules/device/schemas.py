from pydantic import BaseModel
from typing import Optional, Any, Dict, List
from uuid import UUID
from datetime import datetime


class DeviceCreate(BaseModel):
    device_id: str
    name: str
    product_id: UUID
    group_id: Optional[UUID] = None


class DeviceUpdate(BaseModel):
    name: Optional[str] = None
    group_id: Optional[UUID] = None
    alert_emails: Optional[List[str]] = None


class DeviceOut(BaseModel):
    id: UUID
    device_id: str
    name: str
    product_id: UUID
    owner_id: UUID
    group_id: Optional[UUID]
    status: str
    shadow: Dict[str, Any]
    alert_emails: List[str] = []
    last_online: Optional[datetime]
    created_at: datetime

    class Config:
        from_attributes = True


class DeviceDetailOut(DeviceOut):
    product_name: Optional[str] = None
    product_key: Optional[str] = None
    properties: Optional[list] = None
    actions: Optional[list] = None
    owner_name: Optional[str] = None


class DeviceGroupCreate(BaseModel):
    name: str
    description: Optional[str] = ""


class DeviceGroupOut(BaseModel):
    id: UUID
    name: str
    description: str
    created_at: datetime

    class Config:
        from_attributes = True
