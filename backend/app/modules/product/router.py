from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List
from uuid import UUID
from app.database import get_db
from app.models import User
from app.modules.auth.service import get_current_user, get_admin_user
from app.modules.product.schemas import ProductCreate, ProductUpdate, ProductOut
from app.modules.product import service

router = APIRouter(prefix="/api/products", tags=["products"])


@router.post("/", response_model=ProductOut)
async def create_product(
    payload: ProductCreate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    data = payload.model_dump()
    data["properties"] = [p.model_dump() if hasattr(p, "model_dump") else p for p in (payload.properties or [])]
    data["actions"] = [a.model_dump() if hasattr(a, "model_dump") else a for a in (payload.actions or [])]
    return await service.create_product(db, data)


@router.get("/", response_model=List[ProductOut])
async def list_products(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    return await service.get_all_products(db)


@router.get("/{product_id}", response_model=ProductOut)
async def get_product(
    product_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    product = await service.get_product_by_id(db, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@router.put("/{product_id}", response_model=ProductOut)
async def update_product(
    product_id: UUID,
    payload: ProductUpdate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    data = payload.model_dump(exclude_unset=True)
    if "properties" in data and data["properties"] is not None:
        data["properties"] = [p.model_dump() if hasattr(p, "model_dump") else p for p in payload.properties]
    if "actions" in data and data["actions"] is not None:
        data["actions"] = [a.model_dump() if hasattr(a, "model_dump") else a for a in payload.actions]
    product = await service.update_product(db, product_id, data)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@router.delete("/{product_id}")
async def delete_product(
    product_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    ok = await service.delete_product(db, product_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"detail": "Product deleted"}
