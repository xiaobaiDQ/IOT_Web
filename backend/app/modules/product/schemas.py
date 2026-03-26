from pydantic import BaseModel
from typing import Optional, List, Any
from uuid import UUID
from datetime import datetime


class PropertyDef(BaseModel):
    key: str
    type: str
    name: str


class ActionDef(BaseModel):
    key: str
    type: str
    name: str


class ProductCreate(BaseModel):
    name: str
    product_key: str
    description: Optional[str] = ""
    properties: List[PropertyDef] = []
    actions: List[ActionDef] = []


class ProductUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    properties: Optional[List[PropertyDef]] = None
    actions: Optional[List[ActionDef]] = None


class ProductOut(BaseModel):
    id: UUID
    name: str
    product_key: str
    description: str
    properties: List[Any]
    actions: List[Any]
    created_at: datetime

    class Config:
        from_attributes = True
