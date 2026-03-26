from pydantic import BaseModel
from typing import Any, Dict, List, Optional
from uuid import UUID
from datetime import datetime


class DeviceDataOut(BaseModel):
    id: UUID
    device_id: str
    data: Dict[str, Any]
    created_at: datetime

    class Config:
        from_attributes = True


class ChartDataPoint(BaseModel):
    timestamp: str
    value: Any


class ChartDataResponse(BaseModel):
    key: str
    name: str
    data: List[ChartDataPoint]
