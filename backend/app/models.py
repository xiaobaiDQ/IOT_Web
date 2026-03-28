import uuid
from datetime import datetime
from sqlalchemy import (
    Column, String, Boolean, Integer, Float, Text, DateTime,
    ForeignKey, JSON, Enum as SAEnum
)
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship
from app.database import Base
import enum


class UserRole(str, enum.Enum):
    admin = "admin"
    user = "user"


class DeviceStatus(str, enum.Enum):
    online = "online"
    offline = "offline"


class CommandStatus(str, enum.Enum):
    pending = "pending"
    success = "success"
    fail = "fail"


class LogType(str, enum.Enum):
    data = "data"
    command = "command"
    status = "status"
    operation = "operation"


class AlarmLogStatus(str, enum.Enum):
    pending = "pending"
    sent = "sent"
    failed = "failed"


# ==================== User ====================
class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    username = Column(String(50), unique=True, nullable=False, index=True)
    email = Column(String(100), unique=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(SAEnum(UserRole), default=UserRole.user, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    devices = relationship("Device", back_populates="owner")
    alarm_logs = relationship("AlarmLog", back_populates="user")


# ==================== Product ====================
class Product(Base):
    __tablename__ = "products"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(100), nullable=False)
    product_key = Column(String(50), unique=True, nullable=False, index=True)
    description = Column(Text, default="")
    properties = Column(JSONB, default=list)
    actions = Column(JSONB, default=list)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    devices = relationship("Device", back_populates="product")


# ==================== Device Group ====================
class DeviceGroup(Base):
    __tablename__ = "device_groups"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(100), nullable=False)
    description = Column(Text, default="")
    created_at = Column(DateTime, default=datetime.utcnow)

    devices = relationship("Device", back_populates="group")


# ==================== Device ====================
class Device(Base):
    __tablename__ = "devices"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    device_id = Column(String(100), unique=True, nullable=False, index=True)
    name = Column(String(100), nullable=False)
    product_id = Column(UUID(as_uuid=True), ForeignKey("products.id"), nullable=False)
    owner_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    group_id = Column(UUID(as_uuid=True), ForeignKey("device_groups.id"), nullable=True)
    status = Column(SAEnum(DeviceStatus), default=DeviceStatus.offline)
    shadow = Column(JSONB, default=dict)
    alert_emails = Column(JSONB, default=list)
    last_online = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    product = relationship("Product", back_populates="devices")
    owner = relationship("User", back_populates="devices")
    group = relationship("DeviceGroup", back_populates="devices")
    data_records = relationship("DeviceData", back_populates="device")
    commands = relationship("Command", back_populates="device")
    alarm_rules = relationship("AlarmRule", back_populates="device")
    alarm_logs = relationship("AlarmLog", back_populates="device")


# ==================== Device Data ====================
class DeviceData(Base):
    __tablename__ = "device_data"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    device_id = Column(String(100), ForeignKey("devices.device_id"), nullable=False, index=True)
    data = Column(JSONB, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    device = relationship("Device", back_populates="data_records")


# ==================== Command ====================
class Command(Base):
    __tablename__ = "commands"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    device_id = Column(String(100), ForeignKey("devices.device_id"), nullable=False, index=True)
    command = Column(JSONB, nullable=False)
    status = Column(SAEnum(CommandStatus), default=CommandStatus.pending)
    response = Column(JSONB, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    device = relationship("Device", back_populates="commands")


# ==================== Log ====================
class Log(Base):
    __tablename__ = "logs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    log_type = Column(SAEnum(LogType), nullable=False, index=True)
    device_id = Column(String(100), nullable=True, index=True)
    user_id = Column(UUID(as_uuid=True), nullable=True)
    content = Column(JSONB, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)


# ==================== Alarm Rule ====================
class AlarmRule(Base):
    __tablename__ = "alarm_rules"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    device_id = Column(String(100), ForeignKey("devices.device_id"), nullable=False, index=True)
    key = Column(String(100), nullable=False, index=True)
    threshold = Column(Float, nullable=False)
    min_threshold = Column(Float, nullable=True)
    max_threshold = Column(Float, nullable=True)
    enabled = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    device = relationship("Device", back_populates="alarm_rules")


# ==================== Alarm Log ====================
class AlarmLog(Base):
    __tablename__ = "alarm_logs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    device_id = Column(String(100), ForeignKey("devices.device_id"), nullable=False, index=True)
    rule_id = Column(UUID(as_uuid=True), ForeignKey("alarm_rules.id"), nullable=False, index=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True, index=True)
    value = Column(Float, nullable=False)
    message = Column(Text, nullable=False)
    status = Column(SAEnum(AlarmLogStatus), default=AlarmLogStatus.pending, nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    device = relationship("Device", back_populates="alarm_logs")
    rule = relationship("AlarmRule")
    user = relationship("User", back_populates="alarm_logs")
