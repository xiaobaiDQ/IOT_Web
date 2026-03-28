import asyncio
import json
import logging
from typing import Dict, Set
from fastapi import WebSocket

logger = logging.getLogger(__name__)


class ConnectionManager:
    """Manages WebSocket connections and per-device subscriptions."""

    def __init__(self):
        self.active_connections: Dict[WebSocket, Set[str]] = {}
        self._lock = asyncio.Lock()

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        async with self._lock:
            self.active_connections[websocket] = set()
        logger.info(f"WebSocket connected. Total: {len(self.active_connections)}")

    async def disconnect(self, websocket: WebSocket):
        async with self._lock:
            self.active_connections.pop(websocket, None)
        logger.info(f"WebSocket disconnected. Total: {len(self.active_connections)}")

    async def subscribe(self, websocket: WebSocket, device_id: str):
        async with self._lock:
            if websocket in self.active_connections:
                self.active_connections[websocket].add(device_id)
        logger.info(f"WebSocket subscribed to device: {device_id}")

    async def unsubscribe(self, websocket: WebSocket, device_id: str):
        async with self._lock:
            if websocket in self.active_connections:
                self.active_connections[websocket].discard(device_id)

    async def unsubscribe_all(self, websocket: WebSocket):
        async with self._lock:
            if websocket in self.active_connections:
                self.active_connections[websocket] = set()

    async def broadcast_to_device(self, device_id: str, message: dict):
        """Send message to all WebSocket clients subscribed to a device."""
        disconnected = []
        async with self._lock:
            targets = [
                ws for ws, subs in self.active_connections.items()
                if device_id in subs
            ]

        for ws in targets:
            try:
                await ws.send_json(message)
            except Exception:
                disconnected.append(ws)

        for ws in disconnected:
            await self.disconnect(ws)

    async def broadcast_status(self, device_id: str, status: str):
        """Broadcast device status change to all subscribers."""
        await self.broadcast_to_device(device_id, {
            "type": "status",
            "device_id": device_id,
            "status": status,
        })

    async def broadcast_alarm(self, device_id: str, alarm: dict):
        await self.broadcast_to_device(device_id, {
            "type": "alarm",
            "device_id": device_id,
            "alarm": alarm,
        })


ws_manager = ConnectionManager()
