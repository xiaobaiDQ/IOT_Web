from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List, Optional
from uuid import UUID
from app.models import Product


async def create_product(db: AsyncSession, data: dict) -> Product:
    product = Product(**data)
    db.add(product)
    await db.flush()
    await db.refresh(product)
    return product


async def get_all_products(db: AsyncSession) -> List[Product]:
    result = await db.execute(select(Product).order_by(Product.created_at.desc()))
    return list(result.scalars().all())


async def get_product_by_id(db: AsyncSession, product_id: UUID) -> Optional[Product]:
    result = await db.execute(select(Product).where(Product.id == product_id))
    return result.scalar_one_or_none()


async def get_product_by_key(db: AsyncSession, product_key: str) -> Optional[Product]:
    result = await db.execute(select(Product).where(Product.product_key == product_key))
    return result.scalar_one_or_none()


async def update_product(db: AsyncSession, product_id: UUID, data: dict) -> Optional[Product]:
    product = await get_product_by_id(db, product_id)
    if not product:
        return None
    for key, value in data.items():
        if value is not None:
            setattr(product, key, value)
    await db.flush()
    await db.refresh(product)
    return product


async def delete_product(db: AsyncSession, product_id: UUID) -> bool:
    product = await get_product_by_id(db, product_id)
    if not product:
        return False
    await db.delete(product)
    await db.flush()
    return True
