# 公开 Beta 参考部署与运维手册

本文档定义推荐的公开 Beta 部署拓扑：Vercel 托管 Vue 前端和邮件中继函数，Railway 运行单实例 Fastify 与独立备份 Cron 服务，Railway PostgreSQL 保存业务数据，Cloudflare R2 私有 Bucket 保存文件与加密备份。部署前应在自己的 Vercel/Railway/R2 账号中完成域名、Secret 与健康检查验收。

```text
Browser ── HTTPS ──> Vercel ── /api/v1/* rewrite ──> Railway Fastify ──> PostgreSQL
   │                                                    │
   ├── presigned PUT ───────────────────────────────────┴────────> private R2
   └── WSS /ws/classroom ───────────────────────────────────────> Railway

Railway Fastify ── HMAC HTTPS ──> Vercel /api/mail-relay ── SMTP 465 ──> Gmail
Railway Backup Cron ── pg_dump + AES-256-GCM ───────────────────────────> private R2
```

Beta 阶段只运行一个后端实例。实时房间状态保存在进程内；增加实例前必须引入跨实例广播与房间协调。

## 1. 生产变量

### Railway API

Railway 后端保存数据库、对象存储和邮件中继配置，但不保存 Gmail 应用密码：

```dotenv
NODE_ENV=production
HOST=0.0.0.0
DATABASE_URL=<Railway PostgreSQL reference>
DATABASE_SSL=true
DATABASE_POOL_MAX=10
APP_ORIGINS=https://international-chinese-platform.vercel.app
PUBLIC_WEBSOCKET_ORIGIN=wss://<railway-public-domain>
SECURE_COOKIES=true
ALLOW_BEARER_AUTH=false
TRUST_PROXY=1
SEED_ON_START=false
VERIFICATION_CODE_SECRET=<at-least-32-random-characters>
MAIL_RELAY_URL=https://international-chinese-platform.vercel.app/api/mail-relay
MAIL_RELAY_SECRET=<shared-at-least-32-character-random-secret>

S3_ENDPOINT=https://<cloudflare-account-id>.r2.cloudflarestorage.com
# 可选：仅当容器内 S3_ENDPOINT 与浏览器访问域名不同时设置（默认回退到 S3_ENDPOINT）
S3_PUBLIC_ENDPOINT=
S3_REGION=auto
S3_BUCKET=<private-production-bucket>
S3_ACCESS_KEY_ID=<bucket-scoped-token-id>
S3_SECRET_ACCESS_KEY=<bucket-scoped-token-secret>
S3_FORCE_PATH_STYLE=false
```

启动时的 Fail-Fast 环境校验规则：

- `MAIL_RELAY_URL` 必须是无用户名、密码、查询参数和片段的 HTTPS URL，且必须与至少 32 个字符的 `MAIL_RELAY_SECRET` 成对配置。
- 公开域名下 `TRUST_PROXY` 必须是明确跳数（例如 `1`）；不要配置成 `true`。
- 生产环境（`NODE_ENV=production`）必须提供 `DATABASE_URL`、至少 32 个字符的 `VERIFICATION_CODE_SECRET`、禁用 `SEED_ON_START=false` 与 `ALLOW_BEARER_AUTH=false`，非回环 `APP_ORIGINS` 必须使用 `https://` 且保持 `SECURE_COOKIES=true`，非回环 `PUBLIC_WEBSOCKET_ORIGIN` 必须使用 `wss://`（或可规范化为 `wss://` 的 `https://`），`AI_API_URL`（如配置）必须使用 `https://`；配置 `AI_API_KEY` 时必须同时提供 `AI_API_URL`，`TURN_USERNAME` 与 `TURN_CREDENTIAL` 必须成对配置且依赖 `TURN_URL`。
- 对象存储采用部分配置校验与 HTTPS 不变量：只要设置了任一 `S3_ENDPOINT`、`S3_PUBLIC_ENDPOINT`、`S3_BUCKET`、`S3_ACCESS_KEY_ID`、`S3_SECRET_ACCESS_KEY`，就必须同时完整配置 `S3_ENDPOINT`、`S3_BUCKET`、`S3_ACCESS_KEY_ID`、`S3_SECRET_ACCESS_KEY`；生产环境下 `S3_PUBLIC_ENDPOINT` 必须使用 `https://`（回环地址除外），当 `APP_ORIGINS` 包含公网域名时 `S3_ENDPOINT` 也必须使用 `https://`（回环地址除外）。
- 当配置了 `S3_PUBLIC_ENDPOINT` 时，服务端内网读写仍走 `S3_ENDPOINT`，而面向浏览器的 SigV4 预签名 `PUT`/下载 URL 使用绑定到 `S3_PUBLIC_ENDPOINT` 的专用签名客户端生成，同时 Fastify Helmet CSP 会自动将 `S3_ENDPOINT`、`S3_PUBLIC_ENDPOINT`（纳入 `connect-src`、`img-src`、`media-src`）与 `PUBLIC_WEBSOCKET_ORIGIN`（纳入 `connect-src`）加入白名单，并强制 `object-src 'none'`、`base-uri 'self'`、`frame-ancestors 'none'`、`form-action 'self'`。

### Vercel environment isolation

`vercel.mjs` 在构建时按部署环境生成路由。Production 必须显式指向生产 Railway；只有建立了独立的 Railway、PostgreSQL 和 R2 staging 后，Preview 才能配置 staging Origin。

```dotenv
PRODUCTION_BACKEND_API_ORIGIN=https://<production-railway-domain>
PREVIEW_BACKEND_API_ORIGIN=https://<staging-railway-domain>
```

缺少 Production Origin 时构建直接失败；Preview 未配置独立 Origin 时，`/api/v1/*` 由本地函数返回 `503 PREVIEW_API_DISABLED`，绝不回退到生产后端。`vercel.mjs` 会在边缘响应头中强制配置 `object-src 'none'`、`base-uri 'self'`、`frame-ancestors 'none'`、`form-action 'self'`、HSTS、Permissions-Policy、X-Content-Type-Options 与 Referrer-Policy，并在 `connect-src` 中允许 `https://*.r2.cloudflarestorage.com`、`wss://*.up.railway.app` 以及当前配置后端对应的 `wss:` Origin。SMTP 与 `MAIL_RELAY_SECRET` 只存在于 Production；即使 Preview 被误配了 Secret，邮件中继也会返回 503。

### Vercel 邮件中继

Railway Hobby 不提供 SMTP 出站能力，因此生产邮件由 Railway 通过 HTTPS 调用 Vercel Function。以下变量只配置在 Vercel 的目标环境：

```dotenv
MAIL_RELAY_SECRET=<same-value-as-railway>
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=yanghanyu2023@gmail.com
SMTP_PASS=<Gmail application password>
MAIL_FROM=International Chinese Platform <yanghanyu2023@gmail.com>
```

中继对 `timestamp + "." + raw JSON` 计算 HMAC-SHA-256，并只接受 5 分钟时间窗内、字段严格为 `email`、`code`、`expiresAt` 的请求。Railway 和 Vercel 必须共享同一个随机中继 Secret；Gmail 应用密码只存在于 Vercel，且变量不得使用 `VITE_` 前缀。

真实 Secret 只录入 Railway/Cloudflare/Vercel，不写入 Git、聊天、构建参数或日志。

## 2. R2 配置

Bucket 必须保持私有。Token 只授予目标 Bucket 的对象读写权限。浏览器 CORS 仅允许正式 Vercel 域名和明确的 staging 域名：

```json
[
  {
    "AllowedOrigins": ["https://international-chinese-platform.vercel.app"],
    "AllowedMethods": ["PUT"],
    "AllowedHeaders": ["Content-Type"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

为 `tmp/` 前缀设置 1 天生命周期删除规则，作为数据库清理 Outbox 之外的兜底。上传只进入 `tmp/uploads/`；服务端完成大小、魔数和 SHA-256 校验后，按 ETag 条件复制到新的 `files/` Key。正式 Key 从不签发 PUT URL。用户头像 `avatarUrl` 只允许相对路径 `/api/v1/files/<uuid>/content`（以及历史 `/uploads/...` 路径）或生产 `https:` URL，拒绝 `javascript:`、`data:`、`vbscript:`、`file:` 与协议相对地址 `//`。

## 3. 发布流程

1. 合并前运行 `pnpm check`、`pnpm audit --prod --audit-level=high`、Playwright 验收与 UX 测试（`pnpm test:e2e -- --grep-invert @visual`）及跨角色 E2E（`python e2e/test_workflows.py`）。
2. 先在 Vercel 配置邮件中继和 SMTP 变量并部署 `/api/mail-relay`；无签名请求应返回 401。
3. Railway 构建 `Dockerfile`；`railway.json` 的 pre-deploy 命令先运行 `node server/db/migrate.js`。
4. `/api/v1/ready` 返回 200 后，让 Vercel 只转发版本化业务 API：

   ```json
   {
     "source": "/api/v1/:path*",
     "destination": "https://<railway-domain>/api/v1/:path*"
   }
   ```

   实际路由由 `vercel.mjs` 根据 `VERCEL_ENV` 和精确 Origin 生成，不再维护静态 `vercel.json`。

5. 将 SPA fallback 放在 rewrite 列表最后。不要转发整个 `/api/*`，否则 `/api/mail-relay` 会被误送到 Railway。
6. 在 Railway 配置生产中继 URL 和共享 Secret；触发真实邮箱验证码，确认 API 不返回开发验证码。
7. 刷新任意 SPA 路由，确认返回页面；请求不存在的 `/api/v1/*`，确认返回 JSON 404 而不是 `index.html`。
8. 完成教师申请、管理员审核、课程、预约、课堂、作业全链路冒烟。

生产发布必须严格按以下顺序执行：

1. 在 Vercel Production 配置 `PRODUCTION_BACKEND_API_ORIGIN`；Preview 只允许配置独立 staging Origin。
2. 先发布 Railway，让 pre-deploy migration 完成，并确认新代码、数据库约束、R2 与邮件中继配置同时生效。
3. 只有 Railway `/api/v1/ready` 返回 200，且 `checks.database`、`checks.storage` 都为 `up` 后，才能发布 Vercel Production。
4. 验证 Production API 返回 JSON、Preview API 返回 503、SPA 深链接刷新正常；验证带 Session Cookie 的跨站写请求（无论是否省略 `Origin` 仅带异常 `Referer`）以及跨站 `/ws/classroom` 握手在消耗一次性票据前被 `403` 拒绝；并验证课堂 WebSocket 票据正常建立连接。
5. 保留上一版 Vercel Deployment 与 Railway Image 作为即时回滚点。003/004 均为扩展型迁移，回滚应用版本时保留新增字段和约束。

生产环境会拒绝 `SEED_ON_START=true`。演示数据只能在本地或测试环境显式执行 `pnpm db:seed`。

## 4. 管理员初始化

空库迁移后，在 Railway 一次性任务中设置 `ADMIN_EMAIL`、`ADMIN_PASSWORD`、`ADMIN_DISPLAY_NAME`，执行：

```bash
node server/db/bootstrap-admin.js
```

命令只创建首个管理员，密码以 scrypt 保存，并标记为必须首次改密。成功后立刻删除 `ADMIN_PASSWORD` Secret。管理员登录后只能查看会话、退出或修改密码；其他 API 在改密前返回 `PASSWORD_RESET_REQUIRED`。

## 5. 探针与监控

- `/api/v1/health`：进程存活。
- `/api/v1/ready`：PostgreSQL 不可用时返回 503；R2 不可用时返回 200 且状态为 `degraded`。
- 监控 5xx、429、进程重启、数据库连接池耗尽、对象清理任务重试，以及 Railway 到中继和 Vercel 到 Gmail 的两段邮件失败。
- 中继 401 通常表示 Secret、签名或时钟问题；502 表示 Gmail 投递失败；503 表示 Vercel 中继环境变量不完整。
- Railway 与 Vercel 日志不得输出 Cookie、验证码、中继 Secret、SMTP 密码、数据库 URL 或 R2 Secret。
- 监控独立备份服务的 Cron 执行状态，并定期确认最新加密对象已写入目标 Bucket。

## 6. 备份与恢复

独立 Railway 服务使用同一运行时镜像，并由 [`railway.backup.json`](../railway.backup.json) 在每天 `18:00 UTC`（北京时间次日 `02:00`）执行 `node server/ops/backup.js`。它使用 PostgreSQL 18 客户端的 `pg_dump --format=custom`，再以 AES-256-GCM 加密并上传私有 Bucket。较新的 `pg_dump` 也兼容本项目本地 PostgreSQL 15 环境。备份服务需要：

```dotenv
DATABASE_URL=<production database>
DATABASE_SSL=true
BACKUP_ENCRYPTION_KEY=<base64 encoded 32-byte key>
S3_ENDPOINT=<same R2 endpoint as API>
S3_REGION=auto
S3_ACCESS_KEY_ID=<backup-capable token id>
S3_SECRET_ACCESS_KEY=<backup-capable token secret>
S3_BACKUP_BUCKET=international-chinese-platform-staging
```

当前公开 Beta 暂时复用 `international-chinese-platform-staging` 作为加密备份 Bucket，生产应用文件仍写入 production Bucket。它不是长期隔离方案：启用真实 staging 文件上传前，应创建专用私有备份 Bucket、迁移已加密对象并更新 `S3_BACKUP_BUCKET`。

保留 7 个日备份和 4 个周备份。每次 Cron 后检查任务成功和新对象时间；每月在临时 PostgreSQL 实例执行恢复演练。

恢复必须先在隔离环境验证。确认目标数据库允许被覆盖后，先通过 `restoreBackup()` 的文件长度与 `ICPBKP1` 魔数头/AES-GCM 认证标签校验再恢复，运行：

```bash
BACKUP_FILE=./backups/latest.dump.enc \
DATABASE_URL=postgresql://<target-connection> \
BACKUP_ENCRYPTION_KEY=<base64-32-byte-key> \
CONFIRM_RESTORE=RESTORE \
node server/ops/restore.js
```

目标 RPO 为 24 小时，RTO 为 4 小时。

## 7. 回滚

- 前端恢复上一版 Vercel Deployment。
- 后端恢复上一版 Railway Image。
- 首发迁移只做扩展型变更；回滚应用时保留新增表和字段，不立即执行破坏性 down migration。
- 如数据损坏，先冻结写入、保存当前应急备份，再按最近一次已验证备份恢复。

## 8. 本地一致环境

```bash
docker compose up -d postgres minio minio-init
pnpm db:migrate
pnpm db:seed
pnpm dev
```

本地 PostgreSQL 在 `127.0.0.1:5432`，MinIO API 在 `127.0.0.1:9000`，控制台在 `127.0.0.1:9001`。若需通过 `docker compose up -d --build` 在容器内运行完整 `app` 服务，`docker-compose.yml` 已为 `app` 配置 `S3_ENDPOINT=http://minio:9000` 与 `S3_PUBLIC_ENDPOINT=http://localhost:${MINIO_PORT:-9000}`，确保容器间内网通信与宿主机浏览器的 SigV4 预签名直传/下载同时可用。不要把 Compose 默认凭据用于公网。

## 9. 已知 Beta 限制

- 单 Railway 后端实例，没有 Redis 房间广播。
- 没有 TURN；严格 NAT 下音视频可能失败。
- 没有支付、正式入学、课程录像或外部付费 AI。
- 多实例和高可用不在本轮范围内。
- Railway Hobby 不能直接发送 SMTP；注册邮件依赖 Vercel HTTPS 中继及 Gmail 可用性。
