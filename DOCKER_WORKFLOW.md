# Docker 打包、上传与部署说明

## 1. 这套文件分别是干嘛的

### `backend/Dockerfile`

后端镜像构建文件。

作用：
- 使用 `python:3.11-slim` 作为基础镜像
- 安装后端运行依赖
- 拷贝 `backend/app` 代码和 `init_db.sql`
- 容器启动时运行 FastAPI

你需要改它的情况：
- 后端新增了系统依赖，比如 `apt-get install` 的包要变
- Python 版本要升级
- 启动命令要改
- 构建镜像时需要额外环境或构建参数

一般情况下：
- 只是改业务代码、接口、数据库逻辑
- 不需要改 `Dockerfile`
- 只需要重新构建镜像

### `frontend/Dockerfile`

前端镜像构建文件。

作用：
- 使用 Node 构建前端产物
- 运行 `npm ci` 和 `npm run build`
- 用 Nginx 承载打包后的静态文件

你需要改它的情况：
- 前端 Node 版本要变
- 构建命令要变
- 静态资源托管方式要变
- Nginx 镜像或发布方式要变

一般情况下：
- 只是改 React 页面、接口调用、组件逻辑
- 不需要改 `Dockerfile`
- 只需要重新构建镜像

### `frontend/nginx.conf`

前端 Nginx 配置文件。

作用：
- 托管前端打包后的页面
- 把 `/api/` 反向代理到后端容器
- 把 `/ws` 代理到后端 WebSocket

你需要改它的情况：
- 前端访问后端的代理路径改了
- 要增加缓存、压缩、跨域等 Nginx 规则
- 前后端路由结构变化

### `scripts/push-images.sh`

Linux 下的自动打包上传脚本。

作用：
- 自动登录阿里云镜像仓库
- 构建后端镜像
- 构建前端镜像
- 自动打标签
- 推送版本标签和 `latest` 标签
- 默认使用国内镜像源，尽量减少构建时下载过慢的问题

支持的关键参数：
- `--version`：指定镜像版本
- `--password`：传入仓库密码
- `--no-cache`：禁用构建缓存
- `--apt-mirror`：指定 Debian 源
- `--pip-index-url`：指定 pip 源
- `--npm-registry`：指定 npm 源

推荐用法：

```bash
bash ./scripts/push-images.sh --version 20260327-234015 --password '你的密码'
```

也可以用环境变量：

```bash
ALIYUN_REGISTRY_PASSWORD='你的密码' bash ./scripts/push-images.sh --version 20260327-234015
```

### `scripts/push-images.ps1`

Windows PowerShell 版本的推送脚本。

作用与 `push-images.sh` 类似，只是给 Windows 环境使用。

### `docker-compose.deploy.yml`

服务器部署编排文件。

作用：
- 定义前端、后端、PostgreSQL、Redis、EMQX 的启动方式
- 定义端口映射
- 定义数据目录挂载
- 定义环境变量文件引用

如果你在服务器上使用 `docker compose` 部署，主要就靠这个文件。

### `docker.deploy.env.example`

`docker compose` 的变量模板文件。

作用：
- 配置镜像地址
- 配置前后端端口
- 配置数据库和 Redis 的目录位置

部署前通常复制成 `.env` 再改。

### `deploy/backend.env.example`

后端运行环境变量模板。

作用：
- 配置数据库连接
- 配置 Redis 连接
- 配置 MQTT 地址
- 配置 JWT 密钥

部署前通常复制成 `deploy/backend.env` 再改。

## 2. 标准打包上传流程

### 第一步：确认代码已经修改完成

建议先确认：
- 后端代码已保存
- 前端代码已保存
- Docker 相关文件已保存

### 第二步：执行自动上传脚本

在项目根目录执行：

```bash
bash ./scripts/push-images.sh --version 20260327-234015 --password '你的阿里云仓库密码'
```

脚本内部会自动执行：
- `docker login`
- `docker build` 后端
- `docker build` 前端
- `docker tag`
- `docker push`

### 第三步：服务器拉取新镜像

如果服务器上已经放好：
- `docker-compose.deploy.yml`
- `.env`
- `deploy/backend.env`

则执行：

```bash
docker compose --env-file .env -f docker-compose.deploy.yml pull
docker compose --env-file .env -f docker-compose.deploy.yml up -d
```

### 第四步：验证服务

```bash
docker compose --env-file .env -f docker-compose.deploy.yml ps
```

健康检查：

```bash
curl http://服务器IP:8000/api/health
```

前端访问：

```text
http://服务器IP:前端端口
```

## 3. 后期改代码时，什么时候需要改 Docker 文件

### 只改业务代码时

例如：
- 改前端页面
- 改后端接口逻辑
- 改数据库查询逻辑
- 改登录逻辑
- 改权限判断

通常：
- 不需要改 `Dockerfile`
- 不需要改 `scripts`
- 只需要重新打包镜像并上传

### 需要改 `Dockerfile` 的情况

#### 后端

例如：
- 新增 Python 系统依赖
- 更换 Python 版本
- 启动命令变化
- 需要更多构建参数

#### 前端

例如：
- 更换 Node 版本
- 更换构建流程
- 更换 Nginx 承载方式
- 代理规则变化

### 需要改 `scripts` 的情况

例如：
- 阿里云镜像仓库地址变了
- 仓库命名空间变了
- 镜像仓库名变了
- 想增加新的构建参数
- 想改默认版本号策略
- 想增加自动部署步骤

通常：
- 只是写业务代码，不需要改 `scripts`

## 4. 为什么上传会慢

常见原因：
- 首次推送镜像层很多
- 服务器网络到阿里云仓库带宽慢
- Docker push 本身需要逐层校验和上传
- 后端镜像里的 Python 依赖层较大
- 前端镜像虽然小一些，但第一次也要完整传

优化思路：
- 尽量复用缓存，不要每次都 `--no-cache`
- 依赖没变时，后续推送只会上传变化层
- 优先使用国内镜像源构建，减少构建阶段等待
- 后续如果需要，可以进一步优化镜像层结构

## 5. 你现在这套脚本是否会自动登录

会。

`scripts/push-images.sh` 中这段就是自动登录：

```bash
printf '%s' "$REGISTRY_PASSWORD" | docker login --username="$REGISTRY_USERNAME" --password-stdin "$REGISTRY_HOST"
```

也就是说：
- 只要你传了 `--password`
- 或者设置了 `ALIYUN_REGISTRY_PASSWORD`
- 它就会自动登录

不需要你先手动执行一次 `docker login`

## 6. 推荐的日常使用方式

### 本地开发

- 前端本地调试
- 后端本地调试
- 功能完成后再打 Docker 镜像

### 准备发布

执行：

```bash
bash ./scripts/push-images.sh --version 版本号 --password '你的密码'
```

### 服务器更新

执行：

```bash
docker compose --env-file .env -f docker-compose.deploy.yml pull
docker compose --env-file .env -f docker-compose.deploy.yml up -d
```

## 7. 当前项目的建议

### 你平时写业务代码时

通常只需要关注：
- `backend/app/**`
- `frontend/src/**`

### 只有以下情况才需要动 Docker 文件

- 基础镜像版本变化
- 系统依赖变化
- 前端代理规则变化
- 部署端口变化
- 仓库地址和推送逻辑变化

### 如果只是功能更新

流程通常是：
- 改代码
- 测试
- 运行 `scripts/push-images.sh`
- 服务器 `pull + up -d`

## 8. 常用命令

### 构建并上传

```bash
bash ./scripts/push-images.sh --version v1.0.0 --password '你的密码'
```

### 查看本地镜像

```bash
docker images
```

### 查看运行中的容器

```bash
docker ps
```

### 查看后端日志

```bash
docker logs -f iot-backend
```

### 查看前端日志

```bash
docker logs -f iot-frontend
```

### 查看 compose 服务状态

```bash
docker compose --env-file .env -f docker-compose.deploy.yml ps
```

## 9. 总结

- `Dockerfile` 负责定义镜像怎么构建
- `nginx.conf` 负责前端代理和静态文件访问
- `scripts/push-images.sh` 负责自动登录、构建、打标签、上传
- `docker-compose.deploy.yml` 负责服务器启动编排
- 平时改业务代码，通常不用改 Docker 文件和脚本
- 改完代码后，重新打包上传镜像，再在服务器拉取更新即可
