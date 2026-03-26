# IoT Platform - Web 物联网平台

一个生产级的 Web IoT 平台，支持多用户、多设备、多产品管理，具备完整的 MQTT 通信、WebSocket 实时推送、设备影子、指令闭环和日志系统。

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | React + Vite, Zustand, TailwindCSS, ECharts |
| 后端 | FastAPI, SQLAlchemy, PostgreSQL, Redis |
| 通信 | MQTT (EMQX), WebSocket |

## 项目结构

```
web_IOT/
├── backend/
│   ├── app/
│   │   ├── main.py                 # 应用入口
│   │   ├── config.py               # 配置管理
│   │   ├── database.py             # 数据库连接
│   │   ├── redis_client.py         # Redis 客户端
│   │   ├── models.py               # 数据库模型
│   │   └── modules/
│   │       ├── auth/               # 认证模块 (JWT)
│   │       │   ├── router.py
│   │       │   ├── service.py
│   │       │   └── schemas.py
│   │       ├── user/               # 用户管理
│   │       │   ├── router.py
│   │       │   ├── service.py
│   │       │   └── schemas.py
│   │       ├── product/            # 产品管理
│   │       │   ├── router.py
│   │       │   ├── service.py
│   │       │   └── schemas.py
│   │       ├── device/             # 设备管理
│   │       │   ├── router.py
│   │       │   ├── service.py
│   │       │   └── schemas.py
│   │       ├── mqtt/               # MQTT 客户端
│   │       │   └── client.py
│   │       ├── ws/                 # WebSocket 管理
│   │       │   ├── router.py
│   │       │   └── manager.py
│   │       ├── data/               # 数据模块
│   │       │   ├── router.py
│   │       │   ├── service.py
│   │       │   └── schemas.py
│   │       ├── command/            # 指令模块
│   │       │   ├── router.py
│   │       │   ├── service.py
│   │       │   └── schemas.py
│   │       └── log/                # 日志模块
│   │           ├── router.py
│   │           ├── service.py
│   │           └── schemas.py
│   ├── init_db.sql                 # 数据库初始化 SQL
│   ├── requirements.txt
│   └── .env.example
│
└── frontend/
    ├── public/
    ├── src/
    │   ├── main.jsx
    │   ├── App.jsx
    │   ├── index.css
    │   ├── api/
    │   │   └── index.js            # API 请求封装
    │   ├── stores/
    │   │   ├── userStore.js        # 用户状态
    │   │   ├── deviceStore.js      # 设备状态
    │   │   ├── wsStore.js          # WebSocket 状态
    │   │   └── dataStore.js        # 数据状态
    │   ├── hooks/
    │   │   └── useWebSocket.js     # WebSocket Hook
    │   ├── components/
    │   │   └── Layout.jsx          # 布局组件
    │   └── pages/
    │       ├── LoginPage.jsx       # 登录页
    │       ├── DeviceListPage.jsx  # 设备列表页
    │       ├── DeviceDetailPage.jsx# 设备详情页
    │       └── admin/
    │           ├── AdminUsersPage.jsx
    │           ├── AdminProductsPage.jsx
    │           ├── AdminDevicesPage.jsx
    │           └── AdminLogsPage.jsx
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    └── postcss.config.js
```

## 快速启动

### 1. 环境要求

- Python 3.10+
- Node.js 18+
- PostgreSQL 14+
- Redis 7+
- EMQX 5+ (MQTT Broker)

### 2. 数据库准备

```bash
# 创建数据库
createdb iot_platform

# 初始化表结构 (二选一)
# 方式A: 使用 SQL 文件
psql -d iot_platform -f backend/init_db.sql

# 方式B: 通过 SQLAlchemy 自动建表 (启动后端时自动执行)
```

### 3. 后端启动

```bash
cd backend

# 创建配置文件
cp .env.example .env
# 编辑 .env 填入实际的数据库/Redis/MQTT 连接信息

# 安装依赖
pip install -r requirements.txt

# 启动服务
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 4. 前端启动

```bash
cd frontend

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

访问 http://localhost:3000

### 5. 默认账号

- 用户名: `admin`
- 密码: `admin123`

## MQTT Topic 规范

| 方向 | Topic 格式 | 说明 |
|------|-----------|------|
| 上报 | `iot/{product_key}/{device_id}/up` | 设备上报数据 |
| 状态 | `iot/{product_key}/{device_id}/status` | 设备在线/离线 |
| 下发 | `iot/{product_key}/{device_id}/down` | 平台下发指令 |

### 上报数据格式

```json
{
  "device_id": "device001",
  "timestamp": 1710000000,
  "data": {
    "temp": 25.5,
    "hum": 60
  }
}
```

### 状态上报格式

```json
{
  "device_id": "device001",
  "timestamp": 1710000000,
  "data": {
    "status": "online"
  }
}
```

## 核心数据流

```
设备 → MQTT(up) → 后端MQTT客户端 → 保存DB + 更新Shadow + WebSocket推送 → 前端实时显示
前端 → API → 创建Command → MQTT(down) → 设备执行 → MQTT(up) → 更新Command状态 → WebSocket通知
```

## API 文档

启动后端后访问: http://localhost:8000/docs (Swagger UI)

## 功能特性

- **用户系统**: 注册/登录, JWT 认证, 管理员/普通用户角色
- **产品系统**: 动态属性(properties)和控制指令(actions)定义
- **设备系统**: 设备注册, 分组, 在线/离线状态追踪
- **设备影子**: JSONB 存储设备最新状态, 页面打开即显示
- **MQTT 通信**: 通配符订阅, 自动消息分发
- **WebSocket**: 按设备订阅, 实时数据推送, 自动重连
- **数据系统**: 历史数据查询, ECharts 折线图
- **指令闭环**: 前端→API→MQTT→设备→MQTT→状态更新
- **日志系统**: 数据/指令/状态/操作四类日志
- **动态 UI**: 根据产品属性类型自动渲染 (number→图表, boolean→开关, string→文本)
