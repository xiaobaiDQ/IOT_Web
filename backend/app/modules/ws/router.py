import json
import logging
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query
from jose import JWTError, jwt
from app.config import get_settings
from app.modules.ws.manager import ws_manager

logger = logging.getLogger(__name__)
settings = get_settings()

router = APIRouter(tags=["websocket"])


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket, token: str = Query(None)):
    if not token:
        await websocket.close(code=4001)
        return

    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            await websocket.close(code=4001)
            return
    except JWTError:
        await websocket.close(code=4001)
        return

    await ws_manager.connect(websocket)

    try:
        while True:
            raw = await websocket.receive_text()
            try:
                msg = json.loads(raw)
            except json.JSONDecodeError:
                continue

            action = msg.get("action")
            device_id = msg.get("device_id")

            if action == "subscribe" and device_id:
                await ws_manager.subscribe(websocket, device_id)
                await websocket.send_json({"type": "subscribed", "device_id": device_id})

            elif action == "unsubscribe" and device_id:
                await ws_manager.unsubscribe(websocket, device_id)
                await websocket.send_json({"type": "unsubscribed", "device_id": device_id})

            elif action == "unsubscribe_all":
                await ws_manager.unsubscribe_all(websocket)

    except WebSocketDisconnect:
        await ws_manager.disconnect(websocket)
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        await ws_manager.disconnect(websocket)
