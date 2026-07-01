# psycho-chat — CLAUDE.md

项目工作记录，方便下次继续开发。

---

## 当前分支

`vrm-model-dev`

---

## 项目状态（截至 2026-05-21）

### 已完成功能

| 功能 | 状态 |
|------|------|
| 用户注册 / 登录 / JWT 鉴权 | ✅ 跑通 |
| 多会话管理（创建、切换、删除） | ✅ 跑通 |
| LLM 流式聊天（SSE） | ✅ 跑通（使用 Qwen/Qwen3-32B 兼容 OpenAI API） |
| default 聊天模式 | ✅ 跑通 |
| psychoanalytic 聊天模式 | ✅ 跑通 |
| SkillSelector 前端切换 skill_mode | ✅ 跑通 |
| VRM 虚拟角色显示（covey.vrm） | ✅ 跑通 |
| VRMA 动画播放（thinking/relaxed/jump/sad/surprised/blush） | ✅ 跑通 |
| 前端情绪检测（关键词规则） | ✅ 跑通 |
| 动画状态根据聊天状态切换 | ✅ 跑通 |
| README.md 更新 | ✅ 已完成 |

### 当前 VRM 设置

- **基础模型**: `covey.vrm`，位于 `frontend/public/vrm/covey.vrm`
- **动画文件**: 位于 `frontend/public/animations/`
  - `relaxed.vrma`（idle 循环）
  - `lookaround.vrma`（idle 轮播）
  - `thinking.vrma`（等待 AI 回复时）
  - `jump.vrma`（happy 状态）
  - `sad.vrma`（sad 状态）
  - `surprised.vrma`（scolding 状态）
  - `blush.vrma`（blush/夸奖状态）
- `sample.vrm` 也在 `frontend/public/vrm/`，但当前不作为默认模型

### 动画状态机

```
初始 → idle
用户发送消息 → thinking
AI 回复完成 →
  情绪 blush → blush（循环，直到下次发消息）
  情绪 happy → happy（循环，直到下次发消息）
  情绪 sad → sad（循环，直到下次发消息）
  情绪 scolding → surprised（循环，直到下次发消息）
  情绪 relaxed → idle（relaxed+lookaround 轮播）
```

---

## 关键技术决策

1. **模型**: 使用 OpenAI-compatible API，当前接的是 Qwen/Qwen3-32B，通过 `.env` 配置 `LLM_API_BASE_URL` 和 `LLM_API_KEY`
2. **情绪检测**: 纯前端关键词规则（`frontend/src/lib/emotion.ts`），不调用 LLM，方便后续替换
3. **VRM 动画**: 使用 `@pixiv/three-vrm` + `@pixiv/three-vrm-animation`，通过 `GLTFLoader` 加载 `.vrma`，`AnimationMixer` 播放
4. **VRM 资源管理**: 后端 `vrm_assets` 表存储资源记录，启动时 seed 默认资源（covey.vrm）
5. **skill_mode 切换**: 前端调用 `PATCH /api/v1/sessions/{id}` 更新，后端校验 skill 是否存在且 `is_active=True`
6. **session 不重置 model_config**: 切换 skill_mode 只改 prompt，不改模型配置（model_name 来自 `.env`）

---

## 重要文件位置

### 前端

| 文件 | 作用 |
|------|------|
| `frontend/src/app/chat/page.tsx` | 聊天主页，管理 animationState 和情绪状态 |
| `frontend/src/components/vrm/vrm-viewer.tsx` | VRM 渲染 + VRMA 动画播放 |
| `frontend/src/components/chat/skill-selector.tsx` | Skill 切换下拉框（含 onChange） |
| `frontend/src/lib/emotion.ts` | 情绪检测工具，优先级 scolding>blush>sad>happy>relaxed |
| `frontend/src/lib/api.ts` | API 封装，含 updateSession() |
| `frontend/src/types/index.ts` | TypeScript 类型定义 |
| `frontend/public/vrm/` | VRM 模型文件 |
| `frontend/public/animations/` | VRMA 动画文件 |

### 后端

| 文件 | 作用 |
|------|------|
| `backend/app/main.py` | FastAPI 入口，含 seed_default_skills() 和 seed_default_vrm_assets() |
| `backend/app/api/v1/chat.py` | SSE 流式聊天接口，根据 session.skill_mode 加载 system_prompt |
| `backend/app/api/v1/sessions.py` | 会话 CRUD，含 PATCH 更新 skill_mode |
| `backend/app/services/session_service.py` | 更新 session 时校验 skill_mode 合法性 |
| `backend/app/config.py` | 配置，从 .env 读取 |

---

## 后端 seed 逻辑（main.py）

启动时自动执行：
1. `seed_default_skills()` — 注入 default 和 psychoanalytic skill 到 DB（如不存在）
2. `seed_default_vrm_assets()` — 修复 DB 中 VRM 资源：
   - 将名为 "Covey" 的资源 file_path 修正为 `/vrm/covey.vrm`，设为 `is_default=True`
   - 如不存在则新建
   - 其他资源设为 `is_default=False`

---

## 运行命令

### 启动项目

```powershell
cd C:\Users\18121\psycho-chat
docker compose up --build
```

### 后台启动

```powershell
docker compose up --build -d
```

### 查看日志

```powershell
docker compose logs -f backend
docker compose logs -f frontend
```

### 数据库迁移

```powershell
docker compose exec backend alembic upgrade head
```

### 检查状态

```powershell
docker compose ps
git status
```

### 重启单个服务

```powershell
docker compose restart frontend
docker compose restart backend
```

---

## 已知问题 / 注意事项

1. **数据库 VRM 资源历史遗留**：如果旧数据库中有 `Covey`（`/models/covey.vrm`）和 `Sample` 两条记录且都是 `is_default=True`，启动时 seed 会修正：Covey 路径改为 `/vrm/covey.vrm`，Sample 设为 `is_default=False`

2. **首次安装依赖**：`frontend/package.json` 已添加 `@pixiv/three-vrm-animation`，需要 `--build` 重新安装 npm 依赖

3. **大小写敏感**：Docker/Linux 环境文件名区分大小写，`frontend/public/animations/` 下所有 `.vrma` 文件均为小写命名

4. **VRM 加载延迟**：VRM 模型和 VRMA 动画文件可能较大，首次加载需要几秒；动画缓存在内存中，同一动画第二次切换更快

5. **idle 轮播逻辑**：relaxed 动画循环 8 秒后切换到 lookaround（单次播放 4 秒），然后回到 relaxed，如此循环

---

## 待办 / Roadmap

- [ ] 更完整的情绪识别（可替换 `detectUserEmotion` 为 LLM 分类）
- [ ] RAG / 长期记忆
- [ ] TTS / 语音交互
- [ ] 更多 VRM / VRMA 动画
- [ ] 管理后台完善
- [ ] 完整测试覆盖
- [ ] 生产环境部署配置
- [ ] 更精细的安全策略

---

## Git 忽略规范

不要 `git add` 以下内容：
- `.env`
- `frontend/.next/`
- `node_modules/`
- `frontend/node_modules/`
- `__pycache__/`
- `*.pyc`
- `*.vrm` / `*.vrma`（根目录下的原始文件，已复制到 public）

已复制到 `frontend/public/` 下的 `.vrm` 和 `.vrma` 文件**应该**提交。

如果 `frontend/.next` 已被 Git 跟踪：

```powershell
git rm -r --cached frontend/.next
```

---

## 访问地址

- 前端：http://localhost:3000
- 后端 API：http://localhost:8000
- Swagger 文档：http://localhost:8000/docs
