# DAMS 修复方案

> 基于 2026-04-17 全面审查（架构 / 安全 / TypeScript / 后端 / i18n 五个维度）整理的可执行修复清单。
> 每一项包含：**影响文件 · 现状 · 修复动作 · 代码示例 · 验证命令**。

---

## 优先级矩阵

| 级别 | 数量 | 建议时间 | 合并策略 |
|------|------|----------|----------|
| 🔴 CRITICAL | 3 | 当天 | 必须 hotfix 合入 main |
| 🟠 HIGH | 10 | 本周 | 拆 PR 合入，禁止跳过 |
| 🟡 MEDIUM | 8 | 本迭代 | 可与重构一起合入 |
| 🟢 LOW | 7 | 下迭代 | 工程化改善 |

---

## 🔴 CRITICAL

### C1. 移除 JWT_SECRET 硬编码兜底

- **文件**：`src/server/auth.ts:4`
- **现状**：`const JWT_SECRET = process.env.JWT_SECRET ?? 'gidc-inventory-jwt-secret-2026'`。未设环境变量将静默使用公开字符串，任何人可自签 `{userId, role:'central_admin'}` 绕过所有鉴权。
- **修复**：启动时强制校验，缺失即 `throw`；长度 ≥ 32 位。

```ts
// src/server/auth.ts
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'

const JWT_SECRET = (() => {
  const s = process.env.JWT_SECRET
  if (!s) throw new Error('JWT_SECRET is required (set in environment)')
  if (s.length < 32) throw new Error('JWT_SECRET must be >= 32 chars')
  return s
})()
const TOKEN_EXPIRY = '24h'
```

- **操作清单**：
  1. 生成新密钥：`openssl rand -base64 48`
  2. 更新 `.env`（本地）与部署环境变量
  3. 旋转后现有 token 失效，需重新登录
- **验证**：`unset JWT_SECRET && npm run dev:server` 应立即报错退出。

### C2. 重写 seed.ts：生产安全 + 强密码

- **文件**：`prisma/seed.ts:9-25, 172-219`
- **现状**：入口无条件 `deleteMany()` 所有业务表；密码硬编码 `admin123/sub123/...`
- **修复**：
  1. 生产环境禁运行
  2. 开发密码从 env 读取，无则随机生成打印到 stdout
  3. 用户首次登录强制改密（需新增 `mustChangePassword` 字段，后续迭代）

```ts
// prisma/seed.ts（头部替换）
async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed in production')
  }
  const defaultPwd = process.env.SEED_DEFAULT_PASSWORD ?? crypto.randomBytes(12).toString('base64url')
  console.log(`Seed default password: ${defaultPwd}`)
  const hashedPwd = await bcrypt.hash(defaultPwd, 10)
  // ...  后续 create 一律使用 hashedPwd
}
```

- **操作清单**：把所有 `await bcrypt.hash('admin123', 10)` 替换为同一个 `hashedPwd` 变量
- **验证**：`NODE_ENV=production npx tsx prisma/seed.ts` 应抛错

### C3. docker-compose 密码改环境变量

- **文件**：`docker-compose.yml:9`
- **现状**：明文 `POSTGRES_PASSWORD: dams_secret` 已入库
- **修复**：

```yaml
# docker-compose.yml
services:
  postgres:
    image: postgres:16-alpine
    container_name: dams-db
    restart: unless-stopped
    environment:
      POSTGRES_DB: ${POSTGRES_DB:-dams}
      POSTGRES_USER: ${POSTGRES_USER:-dams}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?POSTGRES_PASSWORD required}
    ports:
      - "${POSTGRES_PORT:-5434}:5432"
    volumes:
      - dams-pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER:-dams}"]
      interval: 10s
      timeout: 5s
      retries: 5

volumes:
  dams-pgdata:
```

- **操作清单**：
  1. 创建 `.env.example`（见 L3）
  2. 旋转 DB 密码并更新本地 `.env`
  3. `docker compose down -v` 清掉旧卷，重新 up
- **验证**：`docker compose config` 看到密码来自 env，不是字面量

---

## 🟠 HIGH

### H1. 全路由接入 zod schema 校验

- **文件**：所有 `src/server/routes/*.ts`
- **现状**：直接 `const body = await c.req.json()` 后用 `body.xxx`，无类型/范围/白名单校验
- **修复**：引入 `@hono/zod-validator`，为每个路由定义 schema。示例（servers.ts）：

```ts
// src/server/schemas/server.ts（新建）
import { z } from 'zod'

export const serverCreateSchema = z.object({
  sn: z.string().min(1).max(64).regex(/^[A-Z0-9-]+$/),
  brand: z.string().min(1).max(64),
  model: z.string().min(1).max(128),
  assetTag: z.string().max(64).optional(),
  mgmtIp: z.string().ip().optional(),
  dataCenterId: z.string().cuid().optional(),
  subGroup: z.string().max(64),
  businessGroup: z.string().max(64),
  businessDivision: z.string().max(64),
  status: z.enum(['active', 'standby', 'down', 'standardized']).default('active'),
  uploaderUnitCode: z.string().max(32),
  cpuCores: z.number().int().min(1).max(4096).optional(),
  cpuThreads: z.number().int().min(1).max(8192).optional(),
  cpuClockGhz: z.number().min(0).max(10).optional(),
  memoryTotalTb: z.number().min(0).max(1024).optional(),
  // ...全部字段穷举
})

export const serverUpdateSchema = serverCreateSchema.partial().strict()
//                                                         ^^^^^^^ 拒绝未知字段
```

```ts
// src/server/routes/servers.ts
import { zValidator } from '@hono/zod-validator'
import { serverCreateSchema, serverUpdateSchema } from '../schemas/server.js'

app.post('/', zValidator('json', serverCreateSchema), async (c) => {
  const body = c.req.valid('json')  // 类型安全，已校验
  // ...
})

app.put('/:id', zValidator('json', serverUpdateSchema), async (c) => {
  const body = c.req.valid('json')
  // ...
})
```

- **操作清单**：`npm i @hono/zod-validator zod` → 为 servers/data-centers/organizations/dictionary/settings/import/auth 各写一份 schema → 替换路由
- **验证**：`curl -X POST /api/servers -d '{"sn":123}'` 应返回 400 及详细字段错误

### H2. 关闭 uploaderUnitCode 越权写入

- **文件**：`src/server/routes/servers.ts:352`
- **现状**：解构剥离 `sn/createdAt/updatedAt/lifecycleEvents/dataCenter`，**未剥离 `uploaderUnitCode`**。子组管理员可把自己的 server 改成别的 orgCode 达成横向越权。
- **修复**：

```ts
// src/server/routes/servers.ts L352 附近
const {
  sn: _sn,
  createdAt: _ca,
  updatedAt: _ua,
  lifecycleEvents: _le,
  dataCenter: _dc,
  uploaderUnitCode: _uc,   // ← 新增：禁止通过 PUT 修改
  lastModifiedBy: _lm,     // ← 新增：由 server 强制写入
  ...updateData
} = body

// 组织搬迁走独立路由
// app.put('/:id/transfer', requireRole(['central_admin']), ...)
```

- **验证**：用 subgroup_admin token 调 `PUT /api/servers/:id` 传 `uploaderUnitCode: 'OTHER'` 应不生效

### H3. 收紧 CORS + 补安全响应头 + 速率限制

- **文件**：`src/server/index.ts:18`
- **现状**：`app.use('/*', cors())` 默认允许所有来源；无 helmet/secure-headers；无任何 rate limit
- **修复**：

```ts
// src/server/index.ts
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
import { secureHeaders } from 'hono/secure-headers'
import { bodyLimit } from 'hono/body-limit'

export function createApp(): Hono {
  const app = new Hono()

  const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? 'http://localhost:5173')
    .split(',').map(s => s.trim())

  app.use('/*', cors({
    origin: (origin) => allowedOrigins.includes(origin) ? origin : null,
    credentials: true,
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    maxAge: 600,
  }))
  app.use('/*', secureHeaders({
    contentSecurityPolicy: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:'],
    },
    strictTransportSecurity: 'max-age=31536000; includeSubDomains',
    xFrameOptions: 'DENY',
    referrerPolicy: 'strict-origin-when-cross-origin',
  }))
  app.use('/*', bodyLimit({ maxSize: 10 * 1024 * 1024 })) // 10 MB
  app.use('/*', logger())

  // ... 路由注册
  return app
}
```

- **速率限制**（单独 PR，因需 Redis 或内存 store）：

```ts
// 简易内存版（单机够用）：
import { rateLimiter } from 'hono-rate-limiter'
app.use('/api/auth/*', rateLimiter({
  windowMs: 60_000,
  limit: 10,
  keyGenerator: (c) => c.req.header('x-forwarded-for') ?? 'anon',
}))
```

- **验证**：`curl -H "Origin: https://evil.com" /api/health` 响应头不应含 `Access-Control-Allow-Origin`

### H4. 写操作用 $transaction 包裹

- **文件**：`src/server/routes/servers.ts:163-207/380-406/454-477`、`routes/import.ts:194-232/331-376`
- **现状**：`prisma.server.update` + `lifecycleEvent.create` + `auditLog.create` 是 3 次独立写，任一失败留脏数据
- **修复模式**：

```ts
// src/server/routes/servers.ts 示例重写
const [server] = await prisma.$transaction([
  prisma.server.update({
    where: { sn: id },
    data: { ...updateData, lastModifiedBy: user.userId },
  }),
  ...(changedHwLabels.length > 0 ? [prisma.lifecycleEvent.create({
    data: {
      serverId: id,
      event: 'Hardware Specification Updated',
      actor: user.userId,
      detail: `Updated: ${changedHwLabels.join(', ')}`,
    },
  })] : []),
  prisma.auditLog.create({
    data: {
      action: 'update',
      entity: 'server',
      entityId: id,
      actor: user.userId,
      detail: `Updated server ${id}`,
      metadata: { before: /* ... */, after: /* ... */ },
    },
  }),
])
```

- **注意**：批量循环 `for (const sn of sns) { ... }` 改为一次 `$transaction` 或 `createMany + updateMany`
- **验证**：在 `lifecycleEvent.create` 前手动抛异常，验证 `server` 记录不应被更新

### H5. 消灭 N+1 查询

- **文件**：`routes/import.ts:25-53/100-235`、`routes/dashboard.ts:73-122`、`routes/organizations.ts:67-76`
- **修复示例（dashboard stats）**：

```ts
// 改前：遍历 orgs 每个 prisma.server.count（N+1）
// 改后：
const counts = await prisma.server.groupBy({
  by: ['uploaderUnitCode'],
  _count: { sn: true },
})
const countMap = new Map(counts.map(c => [c.uploaderUnitCode, c._count.sn]))
const result = orgs.map(o => ({ ...o, serverCount: countMap.get(o.code) ?? 0 }))
```

- **批量导入**：把循环 `create` 改为 `createMany({ skipDuplicates: true })`
- **验证**：开启 Prisma 日志（`new PrismaClient({ log: ['query'] })`），上传 1000 行，SQL 语句数应 < 10 条

### H6. 添加搜索索引（pg_trgm）

- **文件**：`prisma/schema.prisma` + 新迁移
- **现状**：`routes/servers.ts` 对 `sn/brand/model/assetTag` 做 `contains + mode:'insensitive'`，大数据量全表扫描
- **修复**：新建迁移 `prisma/migrations/YYYYMMDD_add_trgm_indexes/migration.sql`：

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX CONCURRENTLY IF NOT EXISTS server_sn_trgm_idx
  ON "Server" USING gin (sn gin_trgm_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS server_brand_trgm_idx
  ON "Server" USING gin (brand gin_trgm_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS server_model_trgm_idx
  ON "Server" USING gin (model gin_trgm_ops);
CREATE INDEX CONCURRENTLY IF NOT EXISTS server_asset_tag_trgm_idx
  ON "Server" USING gin (asset_tag gin_trgm_ops) WHERE asset_tag IS NOT NULL;
```

- **注意**：Prisma 的 schema.prisma 需配合声明 `@@index(type: Gin)` 或保留此迁移为 raw SQL
- **验证**：`EXPLAIN ANALYZE SELECT * FROM "Server" WHERE sn ILIKE '%ABC%'` 应走 `Bitmap Index Scan`

### H7. 登出 token 撤销 + 缩短 access token

- **文件**：`src/server/auth.ts`、`src/server/routes/auth.ts:56`
- **现状**：JWT 24h，logout 只回 200；token 泄露即 24h 全权
- **修复（最小方案）**：新增 `RevokedToken` 表 + 中间件检查

```prisma
// prisma/schema.prisma 追加
model RevokedToken {
  jti       String   @id
  userId    String
  expiresAt DateTime
  revokedAt DateTime @default(now())

  @@index([expiresAt])
}
```

```ts
// src/server/auth.ts
import { randomUUID } from 'node:crypto'

export function generateToken(userId: string, role: string) {
  const jti = randomUUID()
  const token = jwt.sign({ userId, role, jti }, JWT_SECRET, { expiresIn: '1h' })
  return { token, jti, expiresAt: new Date(Date.now() + 60 * 60 * 1000) }
}

// 中间件增加：
if (decoded.jti && await prisma.revokedToken.findUnique({ where: { jti: decoded.jti } })) {
  return c.json({ success: false, error: 'Token revoked' }, 401)
}
```

```ts
// src/server/routes/auth.ts POST /logout
const decoded = verifyTokenRaw(token)
await prisma.revokedToken.create({
  data: { jti: decoded.jti, userId: decoded.userId, expiresAt: new Date(decoded.exp * 1000) }
})
// 定时清理：DELETE WHERE expiresAt < NOW()
```

- **长期方案**：access token 15 分钟 + refresh token 7 天，refresh 存 DB 可撤销
- **验证**：logout 后再次用同 token 调 API 应返回 401

### H8. 修复前端 `as any` 权限绕过

- **文件**：`src/components/layout/sidebar.tsx:59`
- **现状**：`hasPermission(role, item.requiredPermission as any)`，权限 key 拼错编译器不报错
- **修复**：

```ts
// src/lib/permissions.ts — 导出 key 类型
export type PermissionKey = keyof RolePermissions

// src/components/layout/sidebar.tsx
import type { PermissionKey } from '@/lib/permissions'

interface NavItem {
  readonly id: string
  readonly label: string
  readonly icon: React.ReactNode
  readonly to: string
  readonly requiredPermission?: PermissionKey  // ← 明确类型
}

// 使用处：
return item.requiredPermission
  ? hasPermission(role, item.requiredPermission)  // 无需 as
  : true
```

- **验证**：把某处 `requiredPermission: 'badKey'` 应出现 TS 编译错误

### H9. 合并前后端 ROLE_PERMISSIONS 为单一源

- **文件**：`src/lib/permissions.ts`、`src/server/lib/rbac.ts`
- **现状**：83 行重复定义
- **修复**：抽到共享位置

```
src/
  shared/
    permissions.ts     ← 单一源（ROLE_PERMISSIONS + 类型）
  lib/
    permissions.ts     ← 删除，改为 re-export from ../shared/permissions
  server/
    lib/
      rbac.ts          ← 删除 ROLE_PERMISSIONS，保留 helper
```

```ts
// src/shared/permissions.ts
export type UserRole = 'central_admin' | 'subgroup_admin' | /* ... */
export interface RolePermissions { /* ... */ }
export const ROLE_PERMISSIONS: Record<UserRole, RolePermissions> = { /* ... */ }
```

- **验证**：`grep -r "ROLE_PERMISSIONS.*=" src/` 应只命中 `src/shared/permissions.ts`

### H10. 统一 React Query key 结构

- **文件**：`src/features/inventory/*`、`src/features/**` 所有用到 React Query 的位置
- **现状**：`['servers', page, ...]` 与 `['server', id]` 两套不相干 key，mutation 后缓存失效漏清
- **修复**：集中 key 工厂

```ts
// src/lib/query-keys.ts（新建）
export const qk = {
  servers: {
    all: ['servers'] as const,
    list: (filters: ServerFilters) => [...qk.servers.all, 'list', filters] as const,
    detail: (sn: string) => [...qk.servers.all, 'detail', sn] as const,
  },
  // ...
}

// 使用：
useQuery({ queryKey: qk.servers.list(filters), queryFn: ... })
queryClient.invalidateQueries({ queryKey: qk.servers.all })  // 一次清全部
```

- **验证**：编辑单台后立刻返回列表，数据应已更新（无需刷新）

---

## 🟡 MEDIUM

### M1. 拆大文件

- `src/features/inventory/server-form-dialog.tsx` (539 行) → 拆为 `<ServerFormDialog>` 容器 + `<HardwareSection>` + `<NetworkSection>` + `useServerFormState`
- `src/server/routes/servers.ts` (482 行) → 抽 `src/server/lib/server-filters.ts`（查询构建）+ `src/server/services/server.service.ts`（业务逻辑）
- `src/features/audit/audit-log-page.tsx` (382 行) → 拆过滤器组件 + 表格组件

### M2. 补齐 useCallback 依赖

- `src/features/audit/audit-log-page.tsx:127`、`src/features/settings/settings-page.tsx:105`：在 deps 中加 `t`
- 启用 ESLint `react-hooks/exhaustive-deps: 'error'` 阻断 CI

### M3. 去除 org-page.tsx 硬编码数据

- `src/features/organizations/org-page.tsx:96-98`：`globalCoverage={100}` 等硬编码数字
- 改为从 `/api/dashboard/stats` 拉取；若后端尚未就绪，用 `—` 占位并加 TODO 注释

### M4. lifecycleEvent 吞错改记日志

- `src/server/routes/servers.ts:319`：`.catch(() => {})` 改为

```ts
.catch((err) => {
  console.error('[lifecycle] failed to create event', { sn, err })
})
```

- 更好方案：把 lifecycle 写入也放进 `$transaction`（见 H4）

### M5. 软删除统一

- 新增迁移为 `Server` 加 `deletedAt: DateTime?`
- 列表默认过滤 `deletedAt: null`；`decommission` 操作同时 set `deletedAt`
- 其他模型（Organization/DataCenter/User）按需扩展

### M6. Excel 导入增加上限 + 队列

- `src/server/routes/import.ts:100`：加 `if (rows.length > 5000) return c.json({error: ...}, 413)`
- 超过阈值走后台队列（BullMQ 或 pg-boss），前端轮询 batch 状态

### M7. ESLint unused-vars 错误

- 修改 `eslint.config.js`：

```js
'@typescript-eslint/no-unused-vars': ['error', {
  argsIgnorePattern: '^_',
  varsIgnorePattern: '^_',
  destructuredArrayIgnorePattern: '^_',
  caughtErrorsIgnorePattern: '^_',
  ignoreRestSiblings: true,   // ← 关键：解构 rest 时剥离的字段不算 unused
}],
```

- **验证**：`npm run lint` 0 error

### M8. 错误响应加 `code` 字段

```ts
// src/server/lib/errors.ts（新建）
export function errorResponse(c: Context, code: string, message: string, status = 400) {
  return c.json({ success: false, error: { code, message } }, status)
}

// 所有 c.json({success:false, error:'...'}) 改为调用 errorResponse
```

- 前端按 code 处理（如 `USER_NOT_FOUND` 跳登录、`VALIDATION_ERROR` 显字段错误）

---

## 🟢 LOW — 工程化

### L1. 清理仓库冗余

```bash
cd /DAMS
git rm -r stitch-GIDC-Inventory stitch-GIDC-Inventory.zip
git rm "機房統計.xlsx" "服務器清單模版-20260215 (1).xlsx"
rm -rf .next
# 参考样本搬到 docs/samples/（如有保留需要）或外部存储
```

### L2. 创建 `.env.example`

```env
# .env.example（需入库）
DATABASE_URL="postgresql://dams:CHANGE_ME@localhost:5434/dams?schema=public"
JWT_SECRET="CHANGE_ME_AT_LEAST_32_CHARS_$(openssl rand -base64 48)"
ALLOWED_ORIGINS="http://localhost:5173"
SEED_DEFAULT_PASSWORD=""          # 可选，不设则随机生成
VITE_API_BASE_URL=""
VITE_ENABLE_MSW=false

# Docker
POSTGRES_DB=dams
POSTGRES_USER=dams
POSTGRES_PASSWORD=CHANGE_ME
POSTGRES_PORT=5434
```

### L3. 重写 README.md

包含：项目简介、技术栈、`docker compose up -d` → `npx prisma migrate deploy` → `npx tsx prisma/seed.ts` → `npm run dev:all` 启动步骤、项目结构说明、环境变量清单（引用 `.env.example`）。

### L4. 接入测试框架

```bash
npm i -D vitest @testing-library/react @testing-library/jest-dom jsdom @vitest/coverage-v8
```

- 新增 `vitest.config.ts`；把已有 `src/mocks/handlers` 接到 `setupServer`
- 起点：`src/lib/permissions.test.ts`、`src/server/lib/scope.test.ts`（纯函数易覆盖）
- 目标：关键业务逻辑 80% 覆盖

### L5. ESLint 升级到 type-aware

```js
// eslint.config.js
import tseslint from 'typescript-eslint'
export default tseslint.config({
  extends: [
    ...tseslint.configs.recommendedTypeChecked,
    ...tseslint.configs.stylisticTypeChecked,
  ],
  languageOptions: {
    parserOptions: {
      project: ['./tsconfig.node.json', './tsconfig.app.json'],
      tsconfigRootDir: import.meta.dirname,
    },
  },
  rules: {
    'react-hooks/exhaustive-deps': 'error',
    '@typescript-eslint/no-floating-promises': 'error',
    '@typescript-eslint/no-misused-promises': 'error',
  },
})
```

### L6. 加 husky + lint-staged + 构建校验

```bash
npm i -D husky lint-staged prettier
npx husky init
```

```json
// package.json 追加
"scripts": {
  "typecheck": "tsc -b --noEmit",
  "test": "vitest run",
  "test:coverage": "vitest run --coverage",
  "format": "prettier --write ."
},
"lint-staged": {
  "*.{ts,tsx}": ["eslint --fix", "prettier --write"],
  "*.json": ["prettier --write"]
}
```

```bash
# .husky/pre-commit
npx lint-staged && npm run typecheck && npm run check:i18n
```

### L7. 扩展 i18n 检查脚本

- `scripts/check-i18n.mjs`：把扫描目录从 `['src/features','src/components/layout']` 扩展到整个 `src/`（排除 `src/mocks`、`src/generated`、`src/routeTree.gen.ts`）
- 增加小写英文串检测（排除代码关键字与 className 字符串）

---

## 推荐执行顺序

### Day 1（hotfix PR）
- [ ] C1 JWT 强制校验
- [ ] C3 Docker 密码 env 化 + 旋转
- [ ] H2 uploaderUnitCode 越权修复
- [ ] L2 `.env.example`

### Week 1
- [ ] C2 seed 重写
- [ ] H1 zod schema 全量接入（可拆 3 个 PR：auth/servers/其余）
- [ ] H3 CORS/secure-headers/bodyLimit
- [ ] H7 token 撤销 + 缩短 TTL
- [ ] H8 sidebar `as any` 修复
- [ ] M7 ESLint unused-vars 修复（让 CI 先绿）

### Sprint（2 周内）
- [ ] H4 $transaction 包裹写操作
- [ ] H5 N+1 改 groupBy/createMany
- [ ] H6 pg_trgm 索引
- [ ] H9 权限定义单一源
- [ ] H10 React Query key 工厂
- [ ] M1~M8

### 下迭代
- [ ] L4 vitest + MSW 接入
- [ ] L5 ESLint type-aware
- [ ] L6 husky/lint-staged
- [ ] L7 i18n 扫描扩展
- [ ] L1 清理仓库
- [ ] L3 重写 README

---

## 验证清单（CI 合入门禁）

```bash
# 全部应绿
npm run lint                    # 0 error
npm run typecheck               # 无 TS 错误
npm run check:i18n              # 0 issues
npm run test                    # 所有测试通过
npm run build                   # 构建成功

# 集成烟雾测试（curl）
curl -X POST /api/auth/login -d '{"username":"x","password":"y"}'      # 400（无 schema 时是 500）
curl -H "Origin: https://evil.com" /api/health | grep -v "Allow-Origin" # CORS 拒绝
JWT_SECRET= npm run dev:server                                          # 启动失败
```

---

## 审查原始报告存档

| 维度 | Agent ID | 关键结论 |
|------|----------|----------|
| 架构 | - | 65/100，分层合理，需优化权限重复、组件粒度、API 一致性 |
| 安全 | a990e08fdcf3b8c46 | 3 CRITICAL + 6 HIGH + 7 MEDIUM |
| 代码质量 | a07723ea36b4df3fa | 2 HIGH block + 2 HIGH warn + 4 MEDIUM |
| 后端/DB | afd84be872a32ac2c | 4 HIGH + 4 MEDIUM，缺事务/N+1/密钥 |
| i18n/工具 | a2fa428d5ec5aa31c | 零测试、README 未改、仓库冗余 |
