# AI Drama Studio

`ai-drama-studio` 是一个基于 TypeScript 的 AI 短剧生成编排 MVP。当前版本已经把“新建项目 -> 输入剧情 -> 上传角色参考图 -> 自动拆分镜头 -> 创建生成任务 -> 轮询任务状态 -> 导出时间线”这条主链路串起来，默认使用可演示的 `mock` provider。

## 技术栈

- Next.js 15 + App Router
- TypeScript
- Tailwind CSS
- Prisma + PostgreSQL
- 本地文件存储抽象层，可替换为 S3 / R2
- Route Handlers API
- 任务表 + 轮询机制，并预留 BullMQ 接入点

## 当前可演示能力

1. 在 `/projects/new` 新建项目
2. 在 `/projects/[projectId]` 保存剧情草稿
3. 添加角色资料、`profile summary` 和参考图
4. 调用 `scriptParser` 将剧情拆成 scenes 和 shots
5. 为每个 shot 自动生成提示词与 `GenerationTask`
6. 在 `/projects/[projectId]/shots` 轮询任务状态并支持单镜头重试
7. 任务成功后自动创建 `VideoAsset`
8. 在 `/projects/[projectId]/export` 读取 timeline 并创建 `ExportJob`

## 目录说明

```text
app/
  api/                               Route handlers
  projects/                          项目列表、详情、镜头任务、导出页
  settings/                          Provider 配置说明
components/
  forms/                             新建项目、剧情、角色表单
  project/                           项目详情与 scenes 展示
  shot/                              shot 卡片与任务看板
  timeline/                          导出时间线界面
lib/
  export/                            ffmpeg 封装与 fallback
  providers/                         Provider Adapter 抽象与 mock 实现
  repositories/                      Prisma 查询封装
  script-parser/                     剧情拆分 scenes / shots
  storage/                           本地存储抽象
  tasks/                             任务状态流转、轮询、重试
prisma/
  schema.prisma                      数据模型
  seed.ts                            演示种子数据
public/
  outputs/                           mock 视频与导出产物
  placeholders/                      演示参考图
  uploads/                           本地上传文件
```

## 数据模型

核心模型：

- `User`
- `Project`
- `Character`
- `ReferenceImage`
- `Scene`
- `Shot`
- `PromptTemplate`
- `GenerationTask`
- `VideoAsset`
- `ExportJob`

辅助模型：

- `ShotCharacter`：支持一个 shot 绑定多个角色

关键字段补充：

- `Character.profileSummary`：角色一致性基础画像
- `GenerationTask.providerMetadata`：mock provider 轮询进度与终态元数据
- `ExportJob.errorMessage`：导出失败原因

## 环境变量

先复制环境文件：

```bash
cp .env.example .env.local
```

PowerShell:

```powershell
Copy-Item .env.example .env.local
```

至少需要：

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/ai_drama_studio?schema=public"
DEFAULT_PROVIDER="mock"
```

## 本地启动步骤

1. 安装依赖

```bash
pnpm install
```

2. 启动 PostgreSQL

方式 A：Docker Compose

```bash
docker compose up -d postgres
```

说明：Docker Desktop / Docker daemon 需要已经启动。

方式 B：使用本机已有 PostgreSQL，并把 `.env.local` 里的 `DATABASE_URL` 改成你的连接串。

3. 初始化数据库

```bash
pnpm db:push
pnpm db:seed
```

4. 启动开发服务器

```bash
pnpm dev
```

5. 打开浏览器

```text
http://localhost:3000
```

## 完整手工演示流程

### 路径一：直接使用种子数据

1. 执行 `pnpm db:seed`
2. 打开首页，进入示例项目 `Midnight Courier`
3. 查看项目详情页中的剧情、角色和拆分后的 scenes
4. 打开 `/projects/[projectId]/shots`
5. 点击 `Poll Now`，观察任务从 `queued / generating` 进入 `success / failed`
6. 如果某个 shot 失败，点击 `Retry`
7. 成功的 shot 会出现 mock `VideoAsset`
8. 打开 `/projects/[projectId]/export`
9. 点击导出，生成 `ExportJob`

### 路径二：从零创建一个项目

1. 打开 `/projects/new`
2. 创建项目标题和 logline
3. 进入项目详情页后，先保存剧情草稿
4. 添加 1 个或多个角色，可上传参考图，也可只填资料
5. 点击 `Parse Into Scenes & Shots`
6. 确认页面出现 scenes / shots
7. 进入 shots 页轮询任务状态
8. 等待 mock provider 生成成功的 clip
9. 进入 export 页导出完整时间线

## 主流程手工测试清单

### 1. 新建项目

- 页面：`/projects/new`
- API：`POST /api/projects`
- 预期：创建成功后跳转到项目详情页

### 2. 保存剧情

- 页面：`/projects/[projectId]`
- API：`PATCH /api/projects/[projectId]`
- 预期：保存成功，提示 `Project draft saved.`

### 3. 上传角色参考图

- 页面：`/projects/[projectId]`
- API：`POST /api/projects/[projectId]/characters`
- 预期：有图时写入 `ReferenceImage`；无图时允许成功，但返回“角色一致性可能较差”的提示

### 4. 解析剧情

- 页面：`/projects/[projectId]`
- API：`POST /api/projects/[projectId]/parse`
- 预期：没有剧情文本时返回错误；有剧情时生成 scenes、shots 和 `GenerationTask`

### 5. 轮询任务

- 页面：`/projects/[projectId]/shots`
- API：
  - `GET /api/projects/[projectId]/shots`
  - `POST /api/projects/[projectId]/tasks/poll`
- 预期：任务按 `draft -> queued -> generating -> success | failed` 流转

### 6. 单镜头重试

- 页面：`/projects/[projectId]/shots`
- API：`POST /api/shots/[shotId]/retry`
- 预期：沿用该 shot 原有角色绑定与 prompt 配置，重新创建任务

### 7. 导出时间线

- 页面：`/projects/[projectId]/export`
- API：`POST /api/projects/[projectId]/export`
- 预期：无可用视频时返回明确错误；有成功 clip 时创建 `ExportJob`

## 任务状态流转

当前生成任务统一使用：

- `draft`
- `queued`
- `generating`
- `success`
- `failed`

实现位置：

- `lib/tasks/status-machine.ts`
- `lib/tasks/generation-service.ts`
- `lib/tasks/polling-service.ts`

## Mock Provider 行为

默认 provider 为 `mock`，位于 [lib/providers/mock-provider.ts](/d:/ai-drama-studio/lib/providers/mock-provider.ts)。

当前行为：

- `createGenerationTask` 后随机进入 `queued` 或 `generating`
- `queryTaskStatus` 在若干次轮询后进入 `success` 或 `failed`
- `success` 时通过 `getResult` 生成 mock clip manifest，并由轮询服务写入 `VideoAsset`
- `failed` 时写入 `errorMessage`

## 替换为真实 Provider

1. 在 `.env.local` 中增加对应 API Key
2. 实现或补全以下 Adapter
   - `lib/providers/jimeng-provider.ts`
   - `lib/providers/seedance-provider.ts`
   - `lib/providers/kling-provider.ts`
3. 保持统一接口
   - `createGenerationTask(input)`
   - `queryTaskStatus(taskId, context)`
   - `getResult(taskId, context)`
4. 在 `lib/providers/index.ts` 注册 provider
5. 把 `DEFAULT_PROVIDER` 改成 `jimeng`、`seedance` 或 `kling`

## 后续接入 JiMeng / Seedance / Kling 的位置

- Provider 注册中心：`lib/providers/index.ts`
- JiMeng Adapter：`lib/providers/jimeng-provider.ts`
- Seedance Adapter：`lib/providers/seedance-provider.ts`
- Kling Adapter：`lib/providers/kling-provider.ts`
- 任务轮询：`lib/tasks/polling-service.ts`
- 任务创建与重试：`lib/tasks/generation-service.ts`
- 队列抽象：`lib/tasks/generation-queue.ts`

## 队列与异步结构

当前 MVP 使用：

- `GenerationTask` 表做持久化任务状态
- shots 页触发轮询
- `lib/tasks/generation-queue.ts` 作为 BullMQ 接入缝

后续接入 Redis + BullMQ 时建议：

1. 用 BullMQ 实现替换现有内联队列抽象
2. 把轮询与状态推进迁移到 worker
3. 继续使用 Prisma 状态字段作为真值源

## ffmpeg 导出说明

- `lib/export/ffmpeg-service.ts` 会先检查本机是否可用 `ffmpeg`
- 如果存在真实视频文件并且 `ffmpeg` 可执行，则走拼接逻辑
- 如果 `ffmpeg` 不可用，或当前资产是 mock manifest，则降级生成 mock 导出结果

## 已知限制

- 当前 `scriptParser` 是规则驱动拆分，不是真正的大模型剧本理解
- `mock` provider 生成的是演示数据，不是实际视频
- 轮询由页面触发，刷新或离开页面后不会有后台 worker 持续推进
- 尚未实现多用户鉴权，默认是单用户占位
- 本地存储只适合开发环境，生产环境应替换为对象存储
- 真实 Provider 的 API Key 配置页目前只提供说明，不直接写入 env

## 已验证命令

```bash
pnpm typecheck
pnpm lint
pnpm build
```

说明：当前代码已经通过类型检查、Lint 和生产构建。若你要完整演示主流程，还需要本地 PostgreSQL 正常可用，并执行 `pnpm db:push` 与 `pnpm db:seed`。
