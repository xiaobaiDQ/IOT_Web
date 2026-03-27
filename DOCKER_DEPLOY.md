# Docker 镜像发布与服务器部署

## 1. 仓库内新增文件

- `backend/Dockerfile`
- `frontend/Dockerfile`
- `frontend/nginx.conf`
- `docker-compose.deploy.yml`
- `docker.deploy.env.example`
- `deploy/backend.env.example`
- `scripts/push-images.ps1`

## 2. 本地上推镜像

先登录阿里云镜像仓库：

```powershell
docker login --username=你的阿里云账号 crpi-txmb5n748iumrp6b.cn-beijing.personal.cr.aliyuncs.com
```

然后在项目根目录执行：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\push-images.ps1
```

如果你想指定版本号：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\push-images.ps1 -Version v1.0.0
```

如果你想更换仓库命名空间或镜像仓库：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\push-images.ps1 `
  -RegistryHost crpi-xxxx.cn-beijing.personal.cr.aliyuncs.com `
  -Namespace iot_pt `
  -BackendRepository iot-backend `
  -FrontendRepository iot-frontend `
  -Version v1.0.0
```

脚本会自动：

- 构建后端镜像
- 构建前端镜像
- 打上版本标签
- 同时推送 `latest` 标签

## 3. 服务器部署目录建议

在服务器创建目录：

```bash
mkdir -p /opt/iot-platform/deploy/data/postgres
mkdir -p /opt/iot-platform/deploy/data/redis
mkdir -p /opt/iot-platform/deploy/data/emqx/data
mkdir -p /opt/iot-platform/deploy/data/emqx/log
mkdir -p /opt/iot-platform/deploy/data/emqx/etc
```

然后把下面这些文件上传到服务器某个目录，比如 `/opt/iot-platform`：

- `docker-compose.deploy.yml`
- `docker.deploy.env.example`
- `deploy/backend.env.example`

## 4. 服务器准备配置文件

### 4.1 复制 compose 环境文件

```bash
cd /opt/iot-platform
cp docker.deploy.env.example .env
```

修改 `.env`：

```env
BACKEND_IMAGE=crpi-your-registry.cn-beijing.personal.cr.aliyuncs.com/iot_pt/iot-backend:latest
FRONTEND_IMAGE=crpi-your-registry.cn-beijing.personal.cr.aliyuncs.com/iot_pt/iot-frontend:latest
FRONTEND_PORT=80
BACKEND_PORT=8000
BACKEND_ENV_FILE=./deploy/backend.env
POSTGRES_DB=app
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres123
POSTGRES_DATA_DIR=./deploy/data/postgres
REDIS_DATA_DIR=./deploy/data/redis
EMQX_MQTT_PORT=1883
EMQX_DASHBOARD_PORT=18083
EMQX_DATA_DIR=./deploy/data/emqx/data
EMQX_LOG_DIR=./deploy/data/emqx/log
EMQX_ETC_DIR=./deploy/data/emqx/etc
```

### 4.2 复制后端环境文件

```bash
mkdir -p /opt/iot-platform/deploy
cp deploy/backend.env.example /opt/iot-platform/deploy/backend.env
```

修改 `/opt/iot-platform/deploy/backend.env`：

```env
DATABASE_URL=postgresql+asyncpg://postgres:postgres123@postgres:5432/app
SYNC_DATABASE_URL=postgresql://postgres:postgres123@postgres:5432/app
REDIS_URL=redis://redis:6379/0
MQTT_BROKER_HOST=emqx
MQTT_BROKER_PORT=1883
SECRET_KEY=请改成你自己的强随机密钥
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440
DEVICE_HEARTBEAT_TIMEOUT_SECONDS=90
DEVICE_HEARTBEAT_CHECK_INTERVAL_SECONDS=15
```

## 5. 服务器拉取并启动

```bash
cd /opt/iot-platform
docker compose --env-file .env -f docker-compose.deploy.yml pull
docker compose --env-file .env -f docker-compose.deploy.yml up -d
```

## 6. 查看运行状态

```bash
docker compose --env-file .env -f docker-compose.deploy.yml ps
docker compose --env-file .env -f docker-compose.deploy.yml logs -f backend
docker compose --env-file .env -f docker-compose.deploy.yml logs -f frontend
```

## 7. 访问地址

- 前端：`http://服务器IP:FRONTEND_PORT`
- EMQX 控制台：`http://服务器IP:EMQX_DASHBOARD_PORT`
- 后端健康检查：`http://服务器IP:BACKEND_PORT/api/health`

## 8. 后续更新版本

在本地重新执行：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\push-images.ps1 -Version v1.0.1
```

然后在服务器更新 `.env` 里的镜像版本，或者继续使用 `latest`，再执行：

```bash
docker compose --env-file .env -f docker-compose.deploy.yml pull
docker compose --env-file .env -f docker-compose.deploy.yml up -d
```

## 9. 如果你已经有独立 PostgreSQL/Redis/EMQX

如果服务器上这些服务已经单独运行，不想由 compose 创建，可以删除 `docker-compose.deploy.yml` 里对应服务，并把 `deploy/backend.env` 里的地址改成实际主机地址。

例如：

```env
DATABASE_URL=postgresql+asyncpg://postgres:postgres123@your-postgres-host:5432/app
SYNC_DATABASE_URL=postgresql://postgres:postgres123@your-postgres-host:5432/app
REDIS_URL=redis://your-redis-host:6379/0
MQTT_BROKER_HOST=your-emqx-host
MQTT_BROKER_PORT=1883
```
