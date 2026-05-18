# psycho-chat

`psycho-chat` 是一个从 0 到 1 搭建的全栈 LLM Web 对话系统脚手架，目标是先完成 MVP，并为后续扩展 RAG、TTS、记忆系统、管理后台打好结构基础。

---

## 1. 项目总体架构说明

### 架构分层

- 前端：Next.js + TypeScript + Tailwind CSS + Zustand + three.js + VRM
- 后端：FastAPI + SQLAlchemy Async + PostgreSQL + Redis + Celery
- 通信：REST API + SSE 流式输出
- 基础设施：Docker Compose

### 核心能力

- 多会话聊天
- 流式响应
- Skill/Mode 可扩展机制
- psychoanalytic mode 独立配置
- VRM 虚拟角色展示
- 请求日志
- 限流、缓存、异步任务

---

## 2. 目录结构

```bash
psycho-chat/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── skills/
│   │   ├── tasks/
│   │   ├── utils/
│   │   ├── config.py
│   │   ├── database.py
│   │   └── main.py
│   ├── alembic/
│   ├── tests/
│   ├── Dockerfile
│   ├── requirements.txt
│   └── alembic.ini
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── stores/
│   │   └── types/
│   ├── public/models/
│   ├── Dockerfile
│   ├── package.json
│   └── tailwind.config.ts
├── docker-compose.yml
└── .env.example
```

---

## 3. 核心模块说明

### 后端模块

- auth：注册、登录、JWT 鉴权
- sessions：多会话管理
- messages：消息分页查询
- chat：SSE 流式对话
- skills：模式配置中心
- prompts：提示词模板管理
- vrm：VRM 资源管理
- admin：日志、任务、系统统计
- tasks：Celery 异步任务

### 前端模块

- 登录页 / 注册页
- Chat 主界面
- 多会话侧栏
- 消息列表
- 输入框
- Skill 选择器
- VRM 渲染组件

---

## 4. 数据库模型设计

已实现以下表与 ORM：

- users
- sessions
- messages
- prompt_templates
- skill_configs
- llm_request_logs
- vrm_assets
- job_tasks

对应实现位于：

- `backend/app/models/user.py`
- `backend/app/models/session.py`
- `backend/app/models/message.py`
- `backend/app/models/prompt_template.py`
- `backend/app/models/skill_config.py`
- `backend/app/models/llm_request_log.py`
- `backend/app/models/vrm_asset.py`
- `backend/app/models/job_task.py`

---

## 5. API 设计

### Auth
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `GET /api/v1/auth/me`

### Sessions
- `GET /api/v1/sessions/`
- `POST /api/v1/sessions/`
- `GET /api/v1/sessions/{session_id}`
- `PATCH /api/v1/sessions/{session_id}`
- `DELETE /api/v1/sessions/{session_id}`

### Messages
- `GET /api/v1/sessions/{session_id}/messages`

### Chat
- `POST /api/v1/chat/{session_id}/chat`
- `POST /api/v1/chat/{session_id}/chat/stream`

### Skills
- `GET /api/v1/skills/`
- `GET /api/v1/skills/{mode_name}`
- `POST /api/v1/skills/`
- `PATCH /api/v1/skills/{mode_name}`

### Prompt Templates
- `GET /api/v1/prompts/`
- `POST /api/v1/prompts/`
- `PATCH /api/v1/prompts/{template_id}`
- `DELETE /api/v1/prompts/{template_id}`

### Models
- `GET /api/v1/models/`
- `PUT /api/v1/models/`

### VRM
- `GET /api/v1/vrm/assets`
- `GET /api/v1/vrm/assets/{asset_id}`
- `GET /api/v1/vrm/expression-map`
- `POST /api/v1/vrm/assets`

### Admin
- `GET /api/v1/admin/stats`
- `GET /api/v1/admin/logs`
- `GET /api/v1/admin/tasks`

---

## 6. 前端关键页面与组件设计

### 页面
- `/`：Landing
- `/login`：登录
- `/register`：注册
- `/chat`：主聊天界面

### 组件
- `ChatSidebar`：会话列表
- `MessageList`：消息渲染
- `ChatInput`：输入与发送
- `SkillSelector`：技能模式选择
- `VrmViewer`：VRM 模型渲染与表情切换

---

## 7. 后端关键代码骨架

关键入口：

- `backend/app/main.py`
- `backend/app/api/router.py`
- `backend/app/api/v1/chat.py`
- `backend/app/services/chat_service.py`

其中：
- chat 接口支持 SSE
- service 层负责 LLM 消息拼接、流式处理、日志写入
- startup 阶段自动注入 default / psychoanalytic skill

---

## 8. Skill 模式设计

### 设计原则

- 不在主聊天逻辑硬编码“精神分析模式”
- Skill 通过 `skill_configs` 表管理
- session 持有 `skill_mode`
- 聊天请求根据 `session.skill_mode` 动态加载 system prompt

### 已支持模式

- `default`
- `psychoanalytic`

### psychoanalytic mode 设计要求落实

- 强调探索、澄清、反映、联想、模式识别
- 避免医疗诊断
- 避免绝对化结论
- 高风险内容切回安全支持性回应
- 语气温和、克制、非权威

---

## 9. Docker Compose

### 启动服务

```bash
docker compose up --build
```

服务包括：

- postgres
- redis
- backend
- worker
- frontend

---

## 10. README / 启动步骤

### 1）复制环境变量

```bash
cp .env.example .env
```

### 2）启动容器

```bash
docker compose up --build
```

### 3）后端地址

- http://localhost:8000
- Swagger: http://localhost:8000/docs

### 4）前端地址

- http://localhost:3000

### 5）数据库迁移

进入 backend 容器后执行：

```bash
alembic upgrade head
```

### 6）运行测试

```bash
cd backend
pytest
```


## 当前脚手架说明

这个版本已经具备：

- 完整目录结构
- 核心 ORM 与 API 骨架
- SSE 聊天流式接口
- Skill 模式机制
- VRM Viewer 组件骨架
- Docker Compose 开发环境
- 基础测试

它已经可以作为直接继续开发的 MVP 脚手架使用。
