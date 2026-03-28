import asyncio
import logging
from typing import Any, Dict, List, Optional
from uuid import UUID
from fastapi import BackgroundTasks, HTTPException
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.config import get_settings
from app.database import async_session
from app.models import AlarmLog, AlarmLogStatus, AlarmRule, Device, User
from app.modules.log.service import add_log
from app.modules.alarm.notifier import send_alarm_digest_email, send_alarm_email
from app.modules.alarm.schemas import AlarmRuleCreate
from app.modules.alarm.utils import acquire_rate_limit, clear_rate_limit, increment_debounce_count, reset_debounce_count
from app.modules.ws.manager import ws_manager

logger = logging.getLogger(__name__)
settings = get_settings()

DEBOUNCE_TRIGGER_COUNT = settings.ALARM_DEBOUNCE_COUNT
ALARM_RATE_LIMIT_SECONDS = settings.ALARM_RATE_LIMIT_SECONDS
ALARM_AGGREGATION_WINDOW_SECONDS = settings.ALARM_AGGREGATION_WINDOW_SECONDS
_pending_alarm_digests: Dict[str, List[Dict[str, Any]]] = {}
_pending_alarm_digest_tasks: Dict[str, asyncio.Task] = {}
_pending_alarm_digest_lock = asyncio.Lock()


def _effective_max_threshold(rule: AlarmRule) -> Optional[float]:
    if rule.max_threshold is not None:
        return rule.max_threshold
    return rule.threshold


def _effective_min_threshold(rule: AlarmRule) -> Optional[float]:
    return rule.min_threshold


def _threshold_summary(rule: AlarmRule) -> str:
    min_threshold = _effective_min_threshold(rule)
    max_threshold = _effective_max_threshold(rule)
    return f"下限 {min_threshold if min_threshold is not None else '-'} / 上限 {max_threshold if max_threshold is not None else '-'}"


def _resolve_alarm_recipients(device: Device) -> List[str]:
    recipients = [email for email in (device.alert_emails or []) if email]
    if recipients:
        return recipients
    if device.owner and device.owner.email:
        return [device.owner.email]
    return []


async def create_alarm_rule(db: AsyncSession, payload: AlarmRuleCreate) -> AlarmRule:
    device = await db.execute(select(Device).where(Device.device_id == payload.device_id))
    if not device.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Device not found")
    if payload.min_threshold is None and payload.max_threshold is None:
        raise HTTPException(status_code=400, detail="At least one threshold is required")

    existing_rule_result = await db.execute(
        select(AlarmRule).where(
            AlarmRule.device_id == payload.device_id,
            AlarmRule.key == payload.key,
        )
    )
    rule = existing_rule_result.scalar_one_or_none()
    if rule:
        rule.min_threshold = payload.min_threshold
        rule.max_threshold = payload.max_threshold
        rule.threshold = payload.max_threshold if payload.max_threshold is not None else payload.min_threshold if payload.min_threshold is not None else rule.threshold
        rule.enabled = payload.enabled
    else:
        rule = AlarmRule(
            **payload.model_dump(),
            threshold=payload.max_threshold if payload.max_threshold is not None else payload.min_threshold if payload.min_threshold is not None else 0,
        )
        db.add(rule)
    await db.flush()
    await db.refresh(rule)
    return rule


async def get_alarm_rules_by_device(db: AsyncSession, device_id: str) -> List[AlarmRule]:
    result = await db.execute(
        select(AlarmRule)
        .where(AlarmRule.device_id == device_id)
        .order_by(AlarmRule.created_at.desc())
    )
    return list(result.scalars().all())


async def get_enabled_alarm_rules_by_device(db: AsyncSession, device_id: str) -> List[AlarmRule]:
    result = await db.execute(
        select(AlarmRule)
        .where(AlarmRule.device_id == device_id, AlarmRule.enabled.is_(True))
        .order_by(AlarmRule.created_at.asc())
    )
    return list(result.scalars().all())


async def get_alarm_logs(
    db: AsyncSession,
    current_user: User,
    device_id: Optional[str] = None,
    limit: int = 100,
    offset: int = 0,
) -> List[AlarmLog]:
    query = (
        select(AlarmLog)
        .options(selectinload(AlarmLog.user))
        .order_by(desc(AlarmLog.created_at))
        .limit(limit)
        .offset(offset)
    )
    if device_id:
        query = query.where(AlarmLog.device_id == device_id)
    if current_user.role.value != "admin":
        query = query.join(Device, Device.device_id == AlarmLog.device_id).where(Device.owner_id == current_user.id)
    result = await db.execute(query)
    return list(result.scalars().all())


async def _update_alarm_log_status(alarm_log_id: UUID, status: AlarmLogStatus) -> None:
    for _ in range(5):
        async with async_session() as db:
            result = await db.execute(select(AlarmLog).where(AlarmLog.id == alarm_log_id))
            alarm_log = result.scalar_one_or_none()
            if alarm_log:
                alarm_log.status = status
                await db.commit()
                return
        await asyncio.sleep(0.2)


async def _update_alarm_log_statuses(alarm_log_ids: List[UUID], status: AlarmLogStatus) -> None:
    if not alarm_log_ids:
        return
    for alarm_log_id in alarm_log_ids:
        await _update_alarm_log_status(alarm_log_id, status)


async def _deliver_alarm_email(
    alarm_log_id: UUID,
    to_email: List[str],
    device_id: str,
    key: str,
    value: float,
    message: str,
    min_threshold: Optional[float],
    max_threshold: Optional[float],
) -> None:
    try:
        await send_alarm_email(to_email, device_id, key, value, message, min_threshold, max_threshold)
        await _update_alarm_log_status(alarm_log_id, AlarmLogStatus.sent)
    except Exception as exc:
        logger.error("Alarm email delivery failed: %s", exc)
        await _update_alarm_log_status(alarm_log_id, AlarmLogStatus.failed)


def _schedule_alarm_delivery(
    alarm_log_id: UUID,
    to_email: List[str],
    device_id: str,
    key: str,
    value: float,
    message: str,
    min_threshold: Optional[float],
    max_threshold: Optional[float],
    background_tasks: BackgroundTasks | None = None,
) -> None:
    if not to_email:
        asyncio.create_task(_update_alarm_log_status(alarm_log_id, AlarmLogStatus.failed))
        return
    if background_tasks is not None:
        background_tasks.add_task(_deliver_alarm_email, alarm_log_id, to_email, device_id, key, value, message, min_threshold, max_threshold)
        return
    asyncio.create_task(_deliver_alarm_email(alarm_log_id, to_email, device_id, key, value, message, min_threshold, max_threshold))


async def _flush_alarm_digest(device_id: str) -> None:
    async with _pending_alarm_digest_lock:
        entries = _pending_alarm_digests.pop(device_id, [])
        _pending_alarm_digest_tasks.pop(device_id, None)
    if not entries:
        return

    recipients = sorted({recipient for entry in entries for recipient in entry["recipients"] if recipient})
    alarm_log_ids = [entry["alarm_log_id"] for entry in entries]
    if not recipients:
        await _update_alarm_log_statuses(alarm_log_ids, AlarmLogStatus.failed)
        return

    try:
        if len(entries) == 1:
            entry = entries[0]
            await send_alarm_email(
                recipients,
                device_id,
                entry["key"],
                entry["value"],
                entry["message"],
                entry["min_threshold"],
                entry["max_threshold"],
            )
        else:
            await send_alarm_digest_email(recipients, device_id, entries)
        await _update_alarm_log_statuses(alarm_log_ids, AlarmLogStatus.sent)
    except Exception as exc:
        logger.error("Aggregated alarm email delivery failed for device %s: %s", device_id, exc)
        await _update_alarm_log_statuses(alarm_log_ids, AlarmLogStatus.failed)


async def _schedule_alarm_digest(device: Device, alarm_log: AlarmLog, rule: AlarmRule, value: float, message: str) -> None:
    entry = {
        "alarm_log_id": alarm_log.id,
        "device_id": device.device_id,
        "key": rule.key,
        "value": value,
        "message": message,
        "min_threshold": _effective_min_threshold(rule),
        "max_threshold": _effective_max_threshold(rule),
        "recipients": _resolve_alarm_recipients(device),
    }
    async with _pending_alarm_digest_lock:
        _pending_alarm_digests.setdefault(device.device_id, []).append(entry)
        task = _pending_alarm_digest_tasks.get(device.device_id)
        if task and not task.done():
            return
        async def delayed_flush() -> None:
            await asyncio.sleep(ALARM_AGGREGATION_WINDOW_SECONDS)
            await _flush_alarm_digest(device.device_id)
        _pending_alarm_digest_tasks[device.device_id] = asyncio.create_task(delayed_flush())


async def trigger_alarm(
    db: AsyncSession,
    device_id: str,
    rule: AlarmRule,
    value: float,
    device: Device,
    owner: Optional[User],
    message: Optional[str] = None,
    is_test: bool = False,
    aggregate_email: bool = True,
    background_tasks: BackgroundTasks | None = None,
) -> AlarmLog:
    min_threshold = _effective_min_threshold(rule)
    max_threshold = _effective_max_threshold(rule)
    message = message or f"设备 {device_id} 的监测项 {rule.key} 当前值 {value} 超出阈值范围（{_threshold_summary(rule)}）"
    alarm_log = AlarmLog(
        device_id=device_id,
        rule_id=rule.id,
        user_id=owner.id if owner else None,
        value=value,
        message=message,
        status=AlarmLogStatus.pending,
    )
    db.add(alarm_log)
    await db.flush()
    await add_log(db, "operation", device_id, str(owner.id) if owner else None, {
        "action": "alarm_test_triggered" if is_test else "alarm_triggered",
        "rule_id": str(rule.id),
        "key": rule.key,
        "value": value,
        "threshold": rule.threshold,
        "min_threshold": min_threshold,
        "max_threshold": max_threshold,
        "message": message,
        "is_test": is_test,
    })
    await ws_manager.broadcast_alarm(
        device_id,
        {
            "id": str(alarm_log.id),
            "device_id": device_id,
            "rule_id": str(rule.id),
            "key": rule.key,
            "value": value,
            "threshold": rule.threshold,
            "min_threshold": min_threshold,
            "max_threshold": max_threshold,
            "message": message,
            "is_test": is_test,
            "status": alarm_log.status.value,
            "created_at": alarm_log.created_at.isoformat(),
        },
    )
    if is_test or not aggregate_email:
        _schedule_alarm_delivery(
            alarm_log.id,
            _resolve_alarm_recipients(device),
            device_id,
            rule.key,
            value,
            message,
            min_threshold,
            max_threshold,
            background_tasks,
        )
    else:
        await _schedule_alarm_digest(device, alarm_log, rule, value, message)
    return alarm_log


async def trigger_test_alarm(
    db: AsyncSession,
    device_id: str,
    key: str,
    value: Optional[float] = None,
    background_tasks: BackgroundTasks | None = None,
) -> AlarmLog:
    device_result = await db.execute(select(Device).options(selectinload(Device.owner)).where(Device.device_id == device_id))
    device = device_result.scalar_one_or_none()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")

    rule_result = await db.execute(
        select(AlarmRule).where(
            AlarmRule.device_id == device_id,
            AlarmRule.key == key,
            AlarmRule.enabled.is_(True),
        )
    )
    rule = rule_result.scalar_one_or_none()
    if not rule:
        raise HTTPException(status_code=404, detail="Alarm rule not found")

    if value is not None:
        test_value = value
    elif _effective_max_threshold(rule) is not None:
        test_value = _effective_max_threshold(rule) + 1
    elif _effective_min_threshold(rule) is not None:
        test_value = _effective_min_threshold(rule) - 1
    else:
        test_value = rule.threshold + 1
    message = f"[测试预警] 设备 {device_id} 的监测项 {key} 当前测试值 {test_value}，阈值范围（{_threshold_summary(rule)}）"
    return await trigger_alarm(
        db,
        device_id,
        rule,
        float(test_value),
        device,
        device.owner,
        message=message,
        is_test=True,
        aggregate_email=False,
        background_tasks=background_tasks,
    )


async def evaluate_device_data(
    db: AsyncSession,
    device_id: str,
    payload_data: dict,
    background_tasks: BackgroundTasks | None = None,
) -> List[AlarmLog]:
    rules = await get_enabled_alarm_rules_by_device(db, device_id)
    if not rules:
        return []

    device_result = await db.execute(select(Device).options(selectinload(Device.owner)).where(Device.device_id == device_id))
    device = device_result.scalar_one_or_none()
    if not device:
        return []

    triggered_logs: List[AlarmLog] = []
    for rule in rules:
        raw_value = payload_data.get(rule.key)
        if raw_value is None:
            await reset_debounce_count(device_id, rule.key)
            continue

        try:
            current_value = float(raw_value)
        except (TypeError, ValueError):
            await reset_debounce_count(device_id, rule.key)
            continue

        min_threshold = _effective_min_threshold(rule)
        max_threshold = _effective_max_threshold(rule)
        is_below_min = min_threshold is not None and current_value < min_threshold
        is_above_max = max_threshold is not None and current_value > max_threshold
        if not (is_below_min or is_above_max):
            await reset_debounce_count(device_id, rule.key)
            await clear_rate_limit(device_id, rule.key)
            continue

        debounce_count = await increment_debounce_count(device_id, rule.key)
        if debounce_count < settings.ALARM_DEBOUNCE_COUNT:
            continue

        can_send = await acquire_rate_limit(device_id, rule.key, settings.ALARM_RATE_LIMIT_SECONDS)
        if not can_send:
            continue

        await reset_debounce_count(device_id, rule.key)
        alarm_log = await trigger_alarm(db, device_id, rule, current_value, device, device.owner, background_tasks=background_tasks)
        triggered_logs.append(alarm_log)

    return triggered_logs
