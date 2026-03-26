-- IoT Platform Database Schema
-- Run this to create the database: createdb iot_platform

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    hashed_password VARCHAR(255) NOT NULL,
    role VARCHAR(10) NOT NULL DEFAULT 'user',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Products
CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    product_key VARCHAR(50) UNIQUE NOT NULL,
    description TEXT DEFAULT '',
    properties JSONB DEFAULT '[]'::jsonb,
    actions JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Device Groups
CREATE TABLE IF NOT EXISTS device_groups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    description TEXT DEFAULT '',
    created_at TIMESTAMP DEFAULT NOW()
);

-- Devices
CREATE TABLE IF NOT EXISTS devices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    device_id VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    product_id UUID NOT NULL REFERENCES products(id),
    owner_id UUID NOT NULL REFERENCES users(id),
    group_id UUID REFERENCES device_groups(id),
    status VARCHAR(10) DEFAULT 'offline',
    shadow JSONB DEFAULT '{}'::jsonb,
    last_online TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_devices_device_id ON devices(device_id);
CREATE INDEX idx_devices_owner_id ON devices(owner_id);
CREATE INDEX idx_devices_product_id ON devices(product_id);

-- Device Data
CREATE TABLE IF NOT EXISTS device_data (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    device_id VARCHAR(100) NOT NULL REFERENCES devices(device_id),
    data JSONB NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_device_data_device_id ON device_data(device_id);
CREATE INDEX idx_device_data_created_at ON device_data(created_at);

-- Commands
CREATE TABLE IF NOT EXISTS commands (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    device_id VARCHAR(100) NOT NULL REFERENCES devices(device_id),
    command JSONB NOT NULL,
    status VARCHAR(10) DEFAULT 'pending',
    response JSONB,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_commands_device_id ON commands(device_id);

-- Logs
CREATE TABLE IF NOT EXISTS logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    log_type VARCHAR(20) NOT NULL,
    device_id VARCHAR(100),
    user_id UUID,
    content JSONB NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_logs_log_type ON logs(log_type);
CREATE INDEX idx_logs_device_id ON logs(device_id);
CREATE INDEX idx_logs_created_at ON logs(created_at);

-- Insert default admin user (password: admin123)
-- bcrypt hash for 'admin123'
INSERT INTO users (username, email, hashed_password, role)
VALUES ('admin', 'admin@iot.com', '$2b$12$LJ3m4ys3uz0b6eTWMHIHMuYPfl6d2.kYLGggGpbEycSuAS0NJGyLq', 'admin')
ON CONFLICT (username) DO NOTHING;
