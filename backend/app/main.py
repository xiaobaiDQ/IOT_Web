import asyncio
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import init_db
from app.modules.auth.router import router as auth_router
from app.modules.user.router import router as user_router
from app.modules.product.router import router as product_router
from app.modules.device.router import router as device_router, group_router
from app.modules.data.router import router as data_router
from app.modules.command.router import router as command_router
from app.modules.log.router import router as log_router
from app.modules.alarm.router import router as alarm_router
from app.modules.ws.router import router as ws_router
from app.modules.mqtt.client import start_mqtt_client, stop_mqtt_client, monitor_device_heartbeats

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting IoT Platform...")
    await init_db()
    logger.info("Database initialized")

    loop = asyncio.get_running_loop()
    heartbeat_stop_event = asyncio.Event()
    heartbeat_task = asyncio.create_task(monitor_device_heartbeats(heartbeat_stop_event))
    start_mqtt_client(loop)
    logger.info("MQTT client started")

    yield

    heartbeat_stop_event.set()
    heartbeat_task.cancel()
    try:
        await heartbeat_task
    except asyncio.CancelledError:
        pass
    stop_mqtt_client()
    logger.info("IoT Platform shutdown complete")


app = FastAPI(
    title="IoT Platform",
    description="Web IoT Platform API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(user_router)
app.include_router(product_router)
app.include_router(device_router)
app.include_router(group_router)
app.include_router(data_router)
app.include_router(command_router)
app.include_router(log_router)
app.include_router(alarm_router)
app.include_router(ws_router)


@app.get("/api/health")
async def health_check():
    return {"status": "ok", "service": "IoT Platform"}
