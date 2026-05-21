# Psycho Chat

## 项目简介

Psycho Chat 是一个基于 FastAPI + Next.js 的全栈 AI 对话系统，支持多会话管理、流式回复、Skill 模式切换、VRM 虚拟角色展示和 VRMA 动画播放。

当前状态为可运行的 full-stack prototype / MVP，具备完整的前后端分离架构和 Docker Compose 本地部署能力。

核心功能：

- LLM 多轮对话（流式 SSE）
- 多会话管理
- Skill 模式切换（default / psychoanalytic）
- VRM 3D 虚拟角色渲染
- VRMA 情绪动画播放
- JWT 认证
- 请求限流与日志
- Celery 异步任务

---

## 技术栈

### Frontend

- Next.js 15（App Router）
- React 19
- TypeScript
- Tailwind CSS
- Zustand（状态管理）
- three.js + @pixiv/three-vrm + @pixiv/three-vrm-animation
- Radix UI（Dialog / Select）

### Backend

- FastAPI
- SQLAlchemy（async）
- PostgreSQL
- Redis
- Celery
- JWT 认证（python-jose）
- OpenAI-compatible LLM API（httpx 流式调用）
- Pydantic v2 + pydantic-settings
- Alembic（数据库迁移）

### Infrastructure

- Docker + Docker Compose
- PostgreSQL 16 容器
- Redis 7 容器
- Backend 服务容器
- Frontend 服务容器
- Celery Worker 容器

---

## 项目架构

整体采用前后端分离架构：

- **Frontend**：负责页面渲染、聊天 UI、状态管理、VRM 3D 角色渲染和动画播放
- **Backend**：负责用户认证、会话管理、消息存储、LLM API 调用、Skill 配置管理
- **PostgreSQL**：持久化用户、会话、消息、Skill 配置、VRM 资源等数据
- **Redis**：请求限流缓存 + Celery 消息队列
- **Celery Worker**：异步任务处理
- **LLM API**：通过 OpenAI-compatible 接口调用大语言模型

```mermaid
flowchart LR
  User[User Browser] --> Frontend[Next.js Frontend :3000]
  Frontend --> Backend[FastAPI Backend :8000]
  Backend --> DB[(PostgreSQL :5432)]
  Backend --> Redis[(Redis :6379)]
  Backend --> LLM[OpenAI-compatible LLM API]
  Worker[Celery Worker] --> Redis
  Worker --> DB
```

---

## 目录结构

```text
psycho-chat/
├── backend/
│   ├── app/
│   │   ├── api/              # API 路由层
│   │   │   ├── router.py     # 汇总所有 v1 路由
│   │   │   └── v1/           # 各模块路由
│   │   ├── middleware/       # 中间件（限流、请求日志）
│   │   ├── models/           # SQLAlchemy ORM 模型
│   │   ├── schemas/          # Pydantic 请求/响应模型
│   │   ├── services/         # 业务逻辑层
│   │   ├── skills/           # Skill 注册机制
│   │   ├── tasks/            # Celery 异步任务
│   │   ├── utils/            # 工具（Redis、安全）
│   │   ├── config.py         # 配置（pydantic-settings）
│   │   ├── database.py       # 数据库连接
│   │   ├── dependencies.py   # FastAPI 依赖注入
│   │   └── main.py           # 应用入口
│   ├── alembic/              # 数据库迁移
│   ├── tests/                # 后端测试
│   ├── Dockerfile
│   ├── requirements.txt
│   └── alembic.ini
├── frontend/
│   ├── src/
│   │   ├── app/              # Next.js App Router 页面
│   │   ├── components/       # UI 组件
│   │   │   ├── chat/         # 聊天相关组件
│   │   │   ├── ui/           # 通用 UI 组件
│   │   │   └── vrm/          # VRM 渲染组件
│   │   ├── hooks/            # React hooks
│   │   ├── lib/              # 工具函数（API、情绪检测）
│   │   ├── stores/           # Zustand 状态管理
│   │   └── types/            # TypeScript 类型定义
│   ├── public/
│   │   ├── vrm/              # VRM 模型文件
│   │   └── animations/       # VRMA 动画文件
│   ├── Dockerfile
│   ├── package.json
│   └── next.config.ts
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

---

## 后端架构说明

### app/main.py

FastAPI 应用入口：
- 注册 CORS、限流、请求日志中间件
- 挂载 API router（`/api/v1` 前缀）
- 启动时通过 lifespan 自动初始化默认 Skill 配置和 VRM 资源

### app/api/

HTTP API 路由层，`app/api/router.py` 汇总所有 v1 路由模块：

| 模块            | 前缀         | 说明              |
|----------------|-------------|-------------------|
| auth           | /auth       | 注册、登录、JWT 认证 |
| sessions       | /sessions   | 会话 CRUD          |
| messages       | /sessions   | 消息分页查询        |
| chat           | /chat       | LLM 对话（含 SSE 流式） |
| skills         | /skills     | Skill 配置管理      |
| prompts        | /prompts    | Prompt 模板管理     |
| vrm            | /vrm        | VRM 资源管理        |
| models_config  | /models     | 模型配置            |
| admin          | /admin      | 管理接口（统计、日志、任务） |

### app/services/

业务逻辑层：
- `auth_service.py`：用户注册、密码验证、JWT 生成
- `chat_service.py`：对话历史拼接、LLM 流式调用、消息保存、请求日志
- `session_service.py`：会话 CRUD、skill_mode 校验

### app/models/

SQLAlchemy 数据模型：
- `user.py`：用户表
- `session.py`：会话表（含 skill_mode、model_config_json）
- `message.py`：消息表
- `skill_config.py`：Skill 配置表（mode_name、system_prompt）
- `vrm_asset.py`：VRM 资源表
- `prompt_template.py`：Prompt 模板表
- `llm_request_log.py`：LLM 请求日志表
- `job_task.py`：异步任务表

### app/schemas/

Pydantic 请求和响应模型，对应各模块的 Create / Update / Response schema。

### app/middleware/

- `rate_limit.py`：基于 Redis 的请求限流
- `request_log.py`：请求日志记录

### app/tasks/

- `celery_app.py`：Celery 应用配置
- `jobs.py`：异步任务定义

---

## 前端架构说明

### src/app/

Next.js App Router 页面：
- `/`：Landing 页面
- `/login`：登录页
- `/register`：注册页
- `/chat`：主聊天界面

### src/components/

| 目录/文件         | 说明                          |
|------------------|-------------------------------|
| chat/chat-sidebar.tsx | 会话列表侧栏              |
| chat/message-list.tsx | 消息渲染                  |
| chat/chat-input.tsx   | 输入框与发送              |
| chat/skill-selector.tsx | Skill 模式切换下拉框    |
| vrm/vrm-viewer.tsx    | VRM 角色渲染 + VRMA 动画播放 |
| ui/                   | 通用 UI 组件（Button、Card） |

### src/stores/

Zustand 状态管理：
- `auth-store.ts`：认证状态（token、用户信息、登录/登出）
- `chat-store.ts`：聊天状态（sessions、messages、skills、VRM assets、streaming）

### src/lib/

- `api.ts`：后端 API 请求封装
- `emotion.ts`：用户情绪检测（关键词规则）
- `utils.ts`：通用工具函数

### frontend/public/

静态资源，Next.js 自动作为根路径提供：
- `vrm/`：VRM 模型文件（covey.vrm）
- `animations/`：VRMA 动画文件

---

## Docker Compose 服务说明

| Service  | 作用                        | 默认端口 |
|----------|----------------------------|----------|
| frontend | Next.js 前端服务            | 3000     |
| backend  | FastAPI 后端服务            | 8000     |
| postgres | PostgreSQL 数据库           | 5432     |
| redis    | Redis 缓存 / Celery broker  | 6379     |
| worker   | Celery Worker              | 无外部端口 |

依赖关系：
- backend 依赖 postgres 和 redis
- worker 依赖 redis，使用与 backend 相同的镜像
- frontend 通过 `NEXT_PUBLIC_API_BASE_URL` 环境变量访问 backend API
- postgres 数据使用 Docker volume `postgres_data` 持久化

---

## 环境变量配置

### 复制环境变量文件

```powershell
cp .env.example .env
```

### 主要环境变量

| 变量名 | 作用 | 示例 / 说明 |
|--------|------|-------------|
| DATABASE_URL | PostgreSQL 异步连接地址 | postgresql+asyncpg://postgres:postgres@postgres:5432/psycho_chat |
| DATABASE_SYNC_URL | PostgreSQL 同步连接地址（Alembic） | postgresql://postgres:postgres@postgres:5432/psycho_chat |
| REDIS_URL | Redis 连接地址 | redis://redis:6379/0 |
| SECRET_KEY | JWT 签名密钥 | 生产环境必须替换为随机长字符串 |
| JWT_ALGORITHM | JWT 算法 | HS256 |
| JWT_EXPIRATION_MINUTES | Token 过期时间 | 30 |
| LLM_API_KEY | LLM API Key | 不要提交到 Git |
| LLM_API_BASE_URL | LLM API 地址 | OpenAI-compatible endpoint |
| LLM_MODEL_NAME | 使用的模型名称 | gpt-4 / Qwen/Qwen3-32B 等 |
| LLM_MAX_TOKENS | 最大生成 token 数 | 2048 |
| LLM_TEMPERATURE | 生成温度 | 0.7 |
| LLM_REQUEST_TIMEOUT | LLM 请求超时（秒） | 60 |
| RATE_LIMIT_REQUESTS | 限流窗口内最大请求数 | 60 |
| RATE_LIMIT_WINDOW | 限流窗口时长（秒） | 60 |
| CELERY_BROKER_URL | Celery broker 地址 | redis://redis:6379/1 |
| CELERY_RESULT_BACKEND | Celery result backend | redis://redis:6379/2 |

注意事项：
- `.env` 不要提交到 Git
- `SECRET_KEY` 不要使用默认值部署生产环境
- `LLM_API_KEY` 不要公开
- Docker Compose 内部服务名是 `postgres`、`redis`，不是 `localhost`

---

## 快速启动

### 1. 准备环境变量

```powershell
cp .env.example .env
# 编辑 .env，填入 LLM_API_KEY 和其他配置
```

### 2. 启动全部服务

```powershell
docker compose up --build
```

### 3. 后台启动

```powershell
docker compose up --build -d
```

### 4. 数据库迁移

```powershell
docker compose exec backend alembic upgrade head
```

### 5. 访问地址

- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs (Swagger): http://localhost:8000/docs

---

## 常用开发命令

### 查看容器状态

```powershell
docker compose ps
```

### 查看日志

```powershell
docker compose logs -f backend
docker compose logs -f frontend
```

### 停止服务

```powershell
docker compose down
```

### 重启单个服务

```powershell
docker compose restart frontend
docker compose restart backend
```

### 重新构建单个服务

```powershell
docker compose up --build -d frontend
docker compose up --build -d backend
```

### 查看 Git 状态

```powershell
git status
```

---

## Skill 模式说明

项目支持通过 Skill 配置切换不同的聊天模式。每个 session 持有 `skill_mode` 字段，聊天时根据该字段动态加载对应的 system prompt。

当前已支持的模式：

| 模式 | 说明 |
|------|------|
| default | 标准 AI 助手模式 |
| psychoanalytic | 心理动力学风格对话模式，强调探索、反思、联想、模式识别 |

Skill 配置存储在 `skill_configs` 数据库表中，后端启动时自动初始化默认配置。前端通过 SkillSelector 组件切换当前会话的模式。

注意：psychoanalytic 模式不是医疗诊断工具，仅为探索性对话风格。高风险内容会触发安全回应。

---

## VRM / VRMA 功能简述

项目支持在聊天页面右侧展示 VRM 3D 虚拟角色，并根据聊天状态播放 VRMA 动画。

- VRM 渲染逻辑：`frontend/src/components/vrm/vrm-viewer.tsx`
- 基础模型：`frontend/public/vrm/covey.vrm`
- 动画资源：`frontend/public/animations/`

动画状态：
- idle：空闲轮播（relaxed + lookaround）
- thinking：等待 AI 回复时播放
- blush / happy / sad / surprised：根据用户输入情绪切换

情绪检测使用前端关键词规则（`frontend/src/lib/emotion.ts`），不依赖后端 LLM。

---

## API 分类

| 分类 | 路径前缀 | 说明 |
|------|----------|------|
| auth | /api/v1/auth | 注册、登录、获取当前用户 |
| sessions | /api/v1/sessions | 会话 CRUD |
| messages | /api/v1/sessions/{id}/messages | 消息分页查询 |
| chat | /api/v1/chat/{id}/chat | LLM 对话（普通 + SSE 流式） |
| skills | /api/v1/skills | Skill 配置管理 |
| prompts | /api/v1/prompts | Prompt 模板管理 |
| vrm | /api/v1/vrm | VRM 资源管理 |
| models | /api/v1/models | 模型配置 |
| admin | /api/v1/admin | 管理接口（统计、日志、任务） |

---

## Git 注意事项

以下文件/目录不应提交到 Git：

```text
frontend/.next/
frontend/node_modules/
node_modules/
.env
.env.local
__pycache__/
*.pyc
.pytest_cache/
.mypy_cache/
.ruff_cache/
```

如果 `frontend/.next` 已被 Git 跟踪，执行：

```powershell
git rm -r --cached frontend/.next
```

提交前建议检查：

```powershell
git status
```

确保没有构建产物、缓存文件或 `.env` 进入暂存区。

---

## Troubleshooting

### 前端改动没生效

```powershell
docker compose restart frontend
```

浏览器 Ctrl + F5 强制刷新。

### 后端改动没生效

```powershell
docker compose restart backend
```

或重新构建：

```powershell
docker compose up --build -d backend
```

### 数据库表不存在 / migration 问题

```powershell
docker compose exec backend alembic upgrade head
```

### 端口冲突

检查以下端口是否被占用：3000、8000、5432、6379。

### 环境变量不生效

- 确认已复制 `.env`
- Docker 服务可能需要重启
- 容器内使用服务名 `postgres` / `redis`，不是 `localhost`

### 静态资源 404

检查文件是否在 `frontend/public/` 下，注意 Docker/Linux 环境区分大小写。

---

## Roadmap

以下为规划中的功能，尚未实现：

- RAG（检索增强生成）
- 长期记忆系统
- TTS / 语音交互
- 更精细的情绪识别（LLM 分类替代关键词规则）
- 更多 VRM / VRMA 动画资源
- 管理后台 UI
- 完整测试覆盖
- 云服务器部署

