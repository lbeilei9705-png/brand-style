# 3D Icon Style Engine MVP

根据 `技术方案.pdf` 搭建的 Figma 插件完整链路 MVP。生图能力通过 `ImageProvider` 隔离，可以在 mock 和真实 API provider 之间切换。

## 项目结构

```text
apps/server          Node.js + TypeScript 后端
apps/web             Web 流程验证端
apps/figma-plugin    Figma 插件 manifest、controller、UI
packages/shared      共享类型、风格 preset、API DTO
```

## 核心链路

Figma 选中对象 / Web 上传素材 → Input Parser → Preprocess → Style Engine → Prompt Builder → Image Provider → Result Scorer → 4 张结果 → Web 展示 / Figma 回插。

## 启动后端和 Web 验证端

需要 Node.js 22.6 或更高版本。开发启动：

```bash
npm run dev
```

生产环境可使用宝塔的“Node 项目”执行 `npm start`，或使用 PM2：

```bash
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup
```

打开：

```text
http://localhost:5180
```

Web 创作工作台：

```text
http://localhost:5180/app
```

工作台与 Figma 插件共用成员身份和额度，以及品牌预设、材质、配色、形状、Skill
和生图服务。每台新设备使用管理员为同一成员生成的新邀请码登录；已有设备不会被
退出。Web 端是独立入口，不会替换或修改 Figma 插件的使用方式。

## 生图 API 配置

本地密钥放在 `.env`，这个文件已经加入 `.gitignore`，不要提交。

```text
IMAGE_PROVIDER=fintopia
FINTOPIA_API_URL=https://all-in-one-ai.fintopia.tech/openai
FINTOPIA_API_KEY=你的 key
FINTOPIA_IMAGE_MODEL=gpt-image-2
FINTOPIA_API_VERSION=
FINTOPIA_API_STYLE=openai
```

如果想临时回到 mock 模式，把 `.env` 改为：

```text
IMAGE_PROVIDER=mock
```

## Figma 插件加载

1. 先启动本地后端：`http://localhost:5180`
2. 在 Figma Desktop 中打开插件开发入口。
3. 选择 `apps/figma-plugin/manifest.json`。
4. 在画布中选中一个或多个图层；按住 Shift 多选时插件会自动同步。
5. 插件顶部选择模型和 Agent。
6. 在底部对话框输入需求并点击“发送并生成”。
7. 选择候选结果并点击“插入 Figma”。

本地开发版可以把 `品牌Figma插件.command` 单独发给用户。它会自动判断是首次
安装还是更新；首次导入后继续双击同一个文件即可获取最新版，无需重复导入
`manifest.json`，也不要求安装 Git 或 Node.js。完整说明见
[`docs/figma-plugin-update.md`](docs/figma-plugin-update.md)。

## 后台管理

打开：

```text
http://localhost:5180/admin.html
```

后台可配置：

- 模型：显示名、provider、模型 ID、API URL、API version、quality、API Key 环境变量名、启用状态
- Agent：名称、描述、系统提示词、默认风格模板、默认负向规则、驱动模型、启用状态
- Markdown 导入：上传 `.md` 后生成 Agent 草稿，确认后保存

API Key 只从服务器环境变量读取，不会写入本地或 Supabase 配置。后台模型表单填写的是环境变量名称，例如 `YUNWU_IMAGE_API_KEY`，不是密钥内容。

## 生产安全配置

正式部署时必须设置独立的后台管理令牌，不要把该令牌写入 Figma 插件：

```text
BRAND_STYLE_ADMIN_TOKEN=足够长的随机字符串
BRAND_STYLE_PLUGIN_RATE_LIMIT=10
BRAND_STYLE_PLUGIN_GLOBAL_RATE_LIMIT=60
BRAND_STYLE_PLUGIN_RATE_WINDOW_MS=60000
BRAND_STYLE_CONVERSATION_RETENTION_DAYS=30
BRAND_STYLE_MEMBER_DAILY_LIMIT=20
BRAND_STYLE_MAX_IN_MEMORY_TASKS=12
BRAND_STYLE_MIN_CLIENT_VERSION=1.0.0
YUNWU_IMAGE_API_KEY=真实密钥
```

插件使用后台生成的一次性成员邀请码登录。服务端只保存邀请码和会话令牌的哈希；邀请码兑换成功后，成员会话不会自动过期，只能由后台撤销，同时仍支持每日生成额度。插件写请求还会按来源地址限流。后台写操作、素材上传、调试接口和对话列表仍需要 `BRAND_STYLE_ADMIN_TOKEN`。旧的 `BRAND_STYLE_ACCESS_TOKEN` 仅作为部署迁移期兼容项。

升级到永久会话时，服务端会保留已过期旧会话的失效状态，并在迁移前生成
`data/member-access.json.pre-permanent-sessions` 备份；尚未到期的旧会话会转为永久有效。

`BRAND_STYLE_ADMIN_TOKEN` 未配置时，后台 API 会拒绝访问，生产部署前必须先设置。成员访问数据当前保存在本机 `data/member-access.json`，只能运行单个 Node.js 服务实例；如果使用 PM2 cluster 或多副本部署，应先迁移到支持事务的数据库存储。

`GET /api/health` 同时返回服务版本、就绪状态和模型密钥缺失项。可每分钟执行 `npm run healthcheck`；设置 `BRAND_STYLE_ALERT_WEBHOOK_URL` 后，失败时会向兼容 JSON Webhook 发送告警。

历史会话只保存参考图的文件名、尺寸等元数据，不会把 Base64 图片写入
`data/conversations.json`。升级时如果旧会话文件超过 8MB，服务端会在解析前流式移除
内嵌图片，并将原文件改名为 `conversations.json.embedded-assets.*.bak` 作为临时备份；
确认历史文字记录正常后可以删除该备份。如果迁移失败且原文件仍超过 128MB，服务会
保护原文件、暂停会话读写并在 `/api/health` 报告未就绪，避免再次因解析大文件崩溃。
服务端同时只保留最近 12 个生成任务，防止模型返回的 Base64 成图在内存中无限累积。

生产隐私政策和使用条款：

- `/privacy.html`
- `/terms.html`
- 支持邮箱：`lbeilei9705@gmail.com`

## API

- `GET /api/health`
- `GET /api/style-presets`
- `POST /api/tasks`
- `GET /api/tasks/:taskId`
- `POST /api/tasks/:taskId/results/:resultId/select`
- `POST /api/telemetry/events`
- `GET /api/admin/telemetry/events`
- `POST /api/diagnostics/export`

## 使用监测与快速排障

监测默认只保存事件、状态、耗时、关联 ID 和脱敏错误摘要，不保存 Token、API key、完整 Prompt、用户正文、base64 图片或签名 URL。远端使用 Supabase `brand_style_telemetry` 表；写入失败时自动降级到权限为 `0600` 的本地 JSONL。建表语句见 `docs/telemetry.sql`。

插件错误会显示 `issueId`。复制该编号后可在项目根目录运行：

```bash
npm run diagnose -- issue_xxx
npm run verify
```

也可以把用户主动下载的诊断 JSON 交给脚本：

```bash
npm run diagnose -- /path/to/brand-style-diagnostics.json
```

只有主动导出时才会在本地诊断包中包含用户选择提供的 Prompt/最近对话；诊断包不会自动上传或持久化正文，默认不包含图片。

## 后续扩展真实生图 API

当前生图能力通过 `ImageProvider` 隔离：

```ts
export interface ImageProvider {
  generate(request: GenerateImageRequest): Promise<GeneratedImage[]>;
}
```

当前已有：

```text
MockImageProvider
FintopiaImageProvider
```

如果之后更换 Nano Banana Pro 或其他模型，只需要新增 provider 并在 `apps/server/src/index.ts` 根据环境变量切换，不需要改 Web 和 Figma 插件调用链路。
