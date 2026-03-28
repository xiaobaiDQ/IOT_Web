import asyncio
import logging
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import Iterable
from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


def _build_html_content(content: str) -> str:
    lines = content.splitlines()
    body = "".join(f"<p>{line}</p>" if line else "<br/>" for line in lines)
    return f"<html><body>{body}</body></html>"


def _send_email_sync(to_email: str | Iterable[str], subject: str, content: str, html_content: str | None = None) -> None:
    from_email = settings.SMTP_FROM_EMAIL or settings.SMTP_USER
    if not (settings.EMAIL_NOTIFICATIONS_ENABLED and settings.SMTP_USER and settings.SMTP_PASSWORD and from_email):
        raise RuntimeError("Email notifications are not configured")
    recipients = [to_email] if isinstance(to_email, str) else [email for email in to_email if email]
    if not recipients:
        raise RuntimeError("No email recipients configured")

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = from_email
    msg["To"] = ", ".join(recipients)
    msg.attach(MIMEText(content, "plain", "utf-8"))
    msg.attach(MIMEText(html_content or _build_html_content(content), "html", "utf-8"))

    with smtplib.SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT) as server:
        server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
        server.sendmail(from_email, recipients, msg.as_string())


async def send_email(to_email: str | Iterable[str], subject: str, content: str, html_content: str | None = None) -> None:
    await asyncio.to_thread(_send_email_sync, to_email, subject, content, html_content)


async def send_alarm_email(
    to_email: str | Iterable[str],
    device_id: str,
    key: str,
    value: float,
    message: str,
    min_threshold: float | None = None,
    max_threshold: float | None = None,
) -> None:
    subject = "【设备告警通知】"
    threshold_text = f"下限：{min_threshold if min_threshold is not None else '-'} / 上限：{max_threshold if max_threshold is not None else '-'}"
    content = (
        "【IoT设备告警】\n\n"
        f"设备ID：{device_id}\n"
        f"监测项：{key}\n"
        f"当前值：{value}\n"
        f"阈值范围：{threshold_text}\n\n"
        f"告警内容：{message}\n\n"
        "请及时处理！"
    )
    html_content = (
        "<html><body>"
        "<h3>【IoT设备告警】</h3>"
        f"<p><strong>设备ID：</strong>{device_id}</p>"
        f"<p><strong>监测项：</strong>{key}</p>"
        f"<p><strong>当前值：</strong>{value}</p>"
        f"<p><strong>阈值范围：</strong>{threshold_text}</p>"
        f"<p><strong>告警内容：</strong>{message}</p>"
        "<p>请及时处理！</p>"
        "</body></html>"
    )
    logger.info("Sending alarm email to %s for device %s", to_email, device_id)
    await send_email(to_email, subject, content, html_content)


async def send_alarm_digest_email(
    to_email: str | Iterable[str],
    device_id: str,
    alarms: list[dict],
) -> None:
    subject = f"【设备多项告警汇总】{device_id}"
    plain_lines = ["【IoT设备多项告警汇总】", "", f"设备ID：{device_id}", "", "本次窗口内新增告警："]
    html_rows: list[str] = []
    for index, alarm in enumerate(alarms, start=1):
        threshold_text = f"下限：{alarm.get('min_threshold') if alarm.get('min_threshold') is not None else '-'} / 上限：{alarm.get('max_threshold') if alarm.get('max_threshold') is not None else '-'}"
        plain_lines.extend([
            f"{index}. 监测项：{alarm.get('key')}",
            f"   当前值：{alarm.get('value')}",
            f"   阈值范围：{threshold_text}",
            f"   告警内容：{alarm.get('message')}",
            "",
        ])
        html_rows.append(
            "<tr>"
            f"<td style='padding:8px;border:1px solid #dbe4f0'>{index}</td>"
            f"<td style='padding:8px;border:1px solid #dbe4f0'>{alarm.get('key')}</td>"
            f"<td style='padding:8px;border:1px solid #dbe4f0'>{alarm.get('value')}</td>"
            f"<td style='padding:8px;border:1px solid #dbe4f0'>{threshold_text}</td>"
            f"<td style='padding:8px;border:1px solid #dbe4f0'>{alarm.get('message')}</td>"
            "</tr>"
        )
    plain_lines.append("请及时处理！")
    content = "\n".join(plain_lines)
    html_content = (
        "<html><body>"
        "<h3>【IoT设备多项告警汇总】</h3>"
        f"<p><strong>设备ID：</strong>{device_id}</p>"
        "<p><strong>本次窗口内新增告警：</strong></p>"
        "<table style='border-collapse:collapse;border:1px solid #dbe4f0'>"
        "<thead><tr>"
        "<th style='padding:8px;border:1px solid #dbe4f0'>序号</th>"
        "<th style='padding:8px;border:1px solid #dbe4f0'>监测项</th>"
        "<th style='padding:8px;border:1px solid #dbe4f0'>当前值</th>"
        "<th style='padding:8px;border:1px solid #dbe4f0'>阈值范围</th>"
        "<th style='padding:8px;border:1px solid #dbe4f0'>告警内容</th>"
        "</tr></thead>"
        f"<tbody>{''.join(html_rows)}</tbody>"
        "</table>"
        "<p>请及时处理！</p>"
        "</body></html>"
    )
    logger.info("Sending aggregated alarm digest to %s for device %s", to_email, device_id)
    await send_email(to_email, subject, content, html_content)
