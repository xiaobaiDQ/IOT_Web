import json
import logging
import threading
import asyncio
from typing import Optional
import paho.mqtt.client as mqtt
from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

_mqtt_client: Optional[mqtt.Client] = None
_loop: Optional[asyncio.AbstractEventLoop] = None


def get_mqtt_client() -> Optional[mqtt.Client]:
    return _mqtt_client


def mqtt_publish(topic: str, payload: str, qos: int = 1):
    """Publish a message to an MQTT topic."""
    client = get_mqtt_client()
    if client and client.is_connected():
        client.publish(topic, payload, qos=qos)
        logger.info(f"MQTT published to {topic}: {payload[:200]}")
    else:
        logger.warning(f"MQTT client not connected. Cannot publish to {topic}")


async def _handle_device_data(device_id: str, product_key: str, data: dict):
    """Handle incoming device data: save to DB, update shadow, push via WebSocket."""
    from app.database import async_session
    from app.modules.data.service import save_device_data
    from app.modules.device.service import update_device_shadow
    from app.modules.log.service import add_log
    from app.modules.ws.manager import ws_manager

    async with async_session() as db:
        try:
            payload_data = data.get("data", {})

            await save_device_data(db, device_id, payload_data)
            await update_device_shadow(db, device_id, payload_data)
            await add_log(db, "data", device_id, None, {
                "action": "data_received",
                "data": payload_data,
            })
            await db.commit()

            await ws_manager.broadcast_to_device(device_id, {
                "type": "data",
                "device_id": device_id,
                "data": payload_data,
                "timestamp": data.get("timestamp"),
            })

        except Exception as e:
            await db.rollback()
            logger.error(f"Error handling device data: {e}")


async def _handle_device_status(device_id: str, product_key: str, data: dict):
    """Handle device online/offline status changes."""
    from app.database import async_session
    from app.modules.device.service import update_device_status
    from app.modules.log.service import add_log
    from app.modules.ws.manager import ws_manager
    from app.models import DeviceStatus

    status_str = data.get("data", {}).get("status", "offline")
    status = DeviceStatus.online if status_str == "online" else DeviceStatus.offline

    async with async_session() as db:
        try:
            await update_device_status(db, device_id, status)
            await add_log(db, "status", device_id, None, {
                "action": "status_change",
                "status": status_str,
            })
            await db.commit()

            await ws_manager.broadcast_status(device_id, status_str)

        except Exception as e:
            await db.rollback()
            logger.error(f"Error handling device status: {e}")


async def _handle_command_response(device_id: str, product_key: str, data: dict):
    """Handle command response from device (closed-loop)."""
    from app.database import async_session
    from app.modules.command.service import update_latest_pending_command
    from app.modules.log.service import add_log
    from app.modules.ws.manager import ws_manager
    from app.models import CommandStatus

    response_data = data.get("data", {})
    cmd_status = CommandStatus.success if response_data.get("success", True) else CommandStatus.fail

    async with async_session() as db:
        try:
            cmd = await update_latest_pending_command(db, device_id, cmd_status, response_data)
            await add_log(db, "command", device_id, None, {
                "action": "command_response",
                "status": cmd_status.value,
                "response": response_data,
            })
            await db.commit()

            await ws_manager.broadcast_to_device(device_id, {
                "type": "command_response",
                "device_id": device_id,
                "data": response_data,
                "status": cmd_status.value,
            })

        except Exception as e:
            await db.rollback()
            logger.error(f"Error handling command response: {e}")


def _on_connect(client, userdata, flags, rc):
    if rc == 0:
        logger.info("MQTT connected successfully")
        client.subscribe("iot/+/+/up", qos=1)
        client.subscribe("iot/+/+/status", qos=1)
        logger.info("Subscribed to iot/+/+/up and iot/+/+/status")
    else:
        logger.error(f"MQTT connection failed with code {rc}")


def _on_disconnect(client, userdata, rc):
    logger.warning(f"MQTT disconnected with code {rc}")


def _on_message(client, userdata, msg):
    """Route MQTT messages to appropriate handlers."""
    global _loop
    try:
        topic = msg.topic
        payload = json.loads(msg.payload.decode("utf-8"))
        parts = topic.split("/")

        if len(parts) != 4:
            logger.warning(f"Invalid topic format: {topic}")
            return

        _, product_key, device_id, msg_type = parts

        logger.info(f"MQTT message: topic={topic}, type={msg_type}")

        if _loop and _loop.is_running():
            if msg_type == "up":
                asyncio.run_coroutine_threadsafe(
                    _handle_device_data(device_id, product_key, payload), _loop
                )
            elif msg_type == "status":
                asyncio.run_coroutine_threadsafe(
                    _handle_device_status(device_id, product_key, payload), _loop
                )

    except json.JSONDecodeError:
        logger.error(f"Invalid JSON payload on topic {msg.topic}")
    except Exception as e:
        logger.error(f"Error processing MQTT message: {e}")


def start_mqtt_client(loop: asyncio.AbstractEventLoop):
    """Initialize and start the MQTT client in a background thread."""
    global _mqtt_client, _loop
    _loop = loop

    _mqtt_client = mqtt.Client(client_id="iot-platform-server", clean_session=True)
    _mqtt_client.on_connect = _on_connect
    _mqtt_client.on_disconnect = _on_disconnect
    _mqtt_client.on_message = _on_message

    def _run():
        try:
            _mqtt_client.connect(settings.MQTT_BROKER_HOST, settings.MQTT_BROKER_PORT, keepalive=60)
            _mqtt_client.loop_forever()
        except Exception as e:
            logger.error(f"MQTT client error: {e}")

    thread = threading.Thread(target=_run, daemon=True)
    thread.start()
    logger.info("MQTT client thread started")


def stop_mqtt_client():
    global _mqtt_client
    if _mqtt_client:
        _mqtt_client.disconnect()
        _mqtt_client.loop_stop()
        logger.info("MQTT client stopped")
