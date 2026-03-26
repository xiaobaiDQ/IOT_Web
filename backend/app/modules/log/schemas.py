from pydantic import BaseModel
from typing import Any, Dict, Optional
from uuid import UUID
from datetime import datetime


class LogOut(BaseModel):
    id: UUID
    log_type: str
    device_id: Optional[str] = None
    user_id: Optional[UUID] = None
    content: Dict[str, Any]
    created_at: datetime

    class Config:
        from_attributes = True
