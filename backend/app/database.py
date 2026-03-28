from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy import text
from sqlalchemy.orm import DeclarativeBase
import uuid
from app.config import get_settings

settings = get_settings()

engine = create_async_engine(settings.DATABASE_URL, echo=False, pool_size=20, max_overflow=10)
async_session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


DEFAULT_ADMIN_PASSWORD_HASH = "$2b$12$tA0Y5q8q7GlKeiv9JJfzP.nBFbhCBxLwy3jE42RqiX7bdNL8zvvau"


async def get_db() -> AsyncSession:
    async with async_session() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        await conn.execute(
            text(
                """
                ALTER TABLE devices
                ADD COLUMN IF NOT EXISTS alert_emails JSONB DEFAULT '[]'::jsonb
                """
            )
        )
        await conn.execute(
            text(
                """
                ALTER TABLE alarm_rules
                ADD COLUMN IF NOT EXISTS min_threshold DOUBLE PRECISION,
                ADD COLUMN IF NOT EXISTS max_threshold DOUBLE PRECISION
                """
            )
        )
        await conn.execute(
            text(
                """
                INSERT INTO users (id, username, email, hashed_password, role, is_active)
                VALUES (:id, :username, :email, :hashed_password, :role, :is_active)
                ON CONFLICT (username) DO NOTHING
                """
            ),
            {
                "id": uuid.uuid4(),
                "username": "admin",
                "email": "admin@iot.com",
                "hashed_password": DEFAULT_ADMIN_PASSWORD_HASH,
                "role": "admin",
                "is_active": True,
            },
        )
