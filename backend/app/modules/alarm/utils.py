import asyncio
import time
from typing import Dict
from app.redis_client import get_redis

_debounce_cache: Dict[str, int] = {}
_rate_limit_cache: Dict[str, float] = {}
_cache_lock = asyncio.Lock()


def _debounce_key(device_id: str, key: str) -> str:
    return f"alarm:debounce:{device_id}:{key}"


def _rate_limit_key(device_id: str, key: str) -> str:
    return f"alarm:ratelimit:{device_id}:{key}"


async def increment_debounce_count(device_id: str, key: str, ttl_seconds: int = 900) -> int:
    cache_key = _debounce_key(device_id, key)
    try:
        redis = await get_redis()
        count = await redis.incr(cache_key)
        if count == 1:
            await redis.expire(cache_key, ttl_seconds)
        return int(count)
    except Exception:
        async with _cache_lock:
            count = _debounce_cache.get(cache_key, 0) + 1
            _debounce_cache[cache_key] = count
            return count


async def reset_debounce_count(device_id: str, key: str) -> None:
    cache_key = _debounce_key(device_id, key)
    try:
        redis = await get_redis()
        await redis.delete(cache_key)
    except Exception:
        async with _cache_lock:
            _debounce_cache.pop(cache_key, None)


async def acquire_rate_limit(device_id: str, key: str, cooldown_seconds: int) -> bool:
    cache_key = _rate_limit_key(device_id, key)
    now = time.time()
    try:
        redis = await get_redis()
        result = await redis.set(cache_key, str(int(now)), ex=cooldown_seconds, nx=True)
        return bool(result)
    except Exception:
        async with _cache_lock:
            expires_at = _rate_limit_cache.get(cache_key)
            if expires_at and expires_at > now:
                return False
            _rate_limit_cache[cache_key] = now + cooldown_seconds
            return True


async def clear_rate_limit(device_id: str, key: str) -> None:
    cache_key = _rate_limit_key(device_id, key)
    try:
        redis = await get_redis()
        await redis.delete(cache_key)
    except Exception:
        async with _cache_lock:
            _rate_limit_cache.pop(cache_key, None)
