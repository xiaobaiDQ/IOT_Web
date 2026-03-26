from pydantic import BaseModel
from typing import Any, Dict, Optional
from uuid import UUID
from datetime import datetime


class CommandCreate(BaseModel):
    device_id: str
    command: Dict[str, Any]


class CommandOut(BaseModel):
    id: UUID
    device_id: str
    command: Dict[str, Any]
    status: str
    response: Optional[Dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
