from datetime import datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, Field


class AlarmRuleCreate(BaseModel):
    device_id: str
    key: str = Field(..., min_length=1, max_length=100)
    min_threshold: Optional[float] = None
    max_threshold: Optional[float] = None
    enabled: bool = True


class AlarmRuleUpdate(BaseModel):
    min_threshold: Optional[float] = None
    max_threshold: Optional[float] = None
    enabled: Optional[bool] = None


class AlarmRuleOut(BaseModel):
    id: UUID
    device_id: str
    key: str
    threshold: float
    min_threshold: Optional[float] = None
    max_threshold: Optional[float] = None
    enabled: bool
    created_at: datetime

    class Config:
        from_attributes = True


class AlarmTestRequest(BaseModel):
    device_id: str
    key: str = Field(..., min_length=1, max_length=100)
    value: Optional[float] = None


class AlarmLogOut(BaseModel):
    id: UUID
    device_id: str
    rule_id: UUID
    value: float
    message: str
    created_at: datetime
    status: str

    class Config:
        from_attributes = True
