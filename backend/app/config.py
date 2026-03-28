from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/iot_platform"
    SYNC_DATABASE_URL: str = "postgresql://postgres:postgres@localhost:5432/iot_platform"
    REDIS_URL: str = "redis://localhost:6379/0"
    MQTT_BROKER_HOST: str = "localhost"
    MQTT_BROKER_PORT: int = 1883
    EMAIL_NOTIFICATIONS_ENABLED: bool = False
    SMTP_HOST: str = "smtp.qq.com"
    SMTP_PORT: int = 465
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM_EMAIL: str = ""
    SECRET_KEY: str = "your-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    ALARM_DEBOUNCE_COUNT: int = 3
    ALARM_RATE_LIMIT_SECONDS: int = 300
    ALARM_AGGREGATION_WINDOW_SECONDS: int = 10
    DEVICE_HEARTBEAT_TIMEOUT_SECONDS: int = 90
    DEVICE_HEARTBEAT_CHECK_INTERVAL_SECONDS: int = 15

    model_config = {
        "env_file": ".env",
        "case_sensitive": False,
        "extra": "ignore",
    }


@lru_cache()
def get_settings() -> Settings:
    return Settings()
