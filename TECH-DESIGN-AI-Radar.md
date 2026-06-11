---
status: final
project: AI Radar — AI 资讯聚合看板
step: 3/5 Tech Design
created: 2026-05-28
updated: 2026-05-28
reviewed-by: Cursor
based-on:
  - "[[姜学长/RESEARCH-AI-Radar]] v4.2 (probes-verified)"
  - "[[姜学长/PRD-AI-Radar]] v2 (Cursor-reviewed)"
---

# Tech Design：AI Radar

> Step 3。将 PRD 中的技术决策转化为可实现的工程方案。

## 1. 技术栈

| 层 | 选型 | 版本 | 理由 |
|----|------|------|------|
| 前端框架 | React + TypeScript | 18+ | 卡片组件天然适合 React；TS 保证 API 契约 |
| 构建工具 | Vite | 5+ | 快；Vercel 原生支持 |
| 样式 | CSS Modules（无 UI 库） | — | MVP 不需要组件库；三列卡片 CSS Grid 足够 |
| 路由 | React Router v6 | 6+ | 仅需 `/` 和 `/queue` 两个路由 |
| 后端框架 | Express | 4+ | 轻量；Node 生态一致 |
| HTTP 客户端 | `node-fetch` (built-in fetch) | Node 18+ | 后端用原生 fetch，前端用浏览器 fetch |
| CORS | `cors` middleware | — | 单行配置 |
| 超时控制 | `AbortController` | — | 原生 API，无需额外依赖 |
| 部署 | Vercel（前端）+ Railway（后端） | — | 免费档足够 |

**无额外依赖**：无状态管理库（React state 足够）、无 UI 库、无数据库、无 ORM。

## 2. 项目结构

```
d:\Andy Project\Trending_topics\
├── frontend/                    # Vercel 部署
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── App.tsx                  # 根组件 + 路由
│   │   │   ├── FeedGrid.tsx             # 三列容器
│   │   │   ├── CardColumn.tsx           # 单列（含标题 + 卡片列表）
│   │   │   ├── NewsCard.tsx             # 单张卡片
│   │   │   ├── SaveButton.tsx           # 保存按钮（含备注输入）
│   │   │   ├── SkeletonCard.tsx         # 骨架屏占位
│   │   │   ├── DegradedColumn.tsx       # 降级 UI
│   │   │   ├── QueueView.tsx            # /queue 页面
│   │   │   ├── QueueItem.tsx            # 队列单条
│   │   │   ├── Header.tsx               # 顶部标题栏
│   │   │   └── Footer.tsx               # 页脚
│   │   ├── hooks/
│   │   │   └── useFeed.ts               # feed 获取 + 刷新逻辑
│   │   ├── types/
│   │   │   └── index.ts                 # 共享类型定义
│   │   ├── api/
│   │   │   └── client.ts               # fetch 封装（base URL + error handling）
│   │   ├── main.tsx                     # 入口
│   │   └── styles/
│   │       ├── grid.module.css
│   │       ├── card.module.css
│   │       └── queue.module.css
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── vercel.json                     # Vercel 部署配置
│
├── backend/                     # Railway 部署（本地 dev 时也在本地跑）
│   ├── src/
│   │   ├── routes/
│   │   │   ├── feed.ts                  # GET /api/feed
│   │   │   └── queue.ts                 # GET/POST/DELETE /api/queue
│   │   ├── services/
│   │   │   ├── hnAlgolia.ts             # HN Algolia fetch + transform
│   │   │   ├── ossInsight.ts            # OSS Insight fetch + transform
│   │   │   ├── lobsters.ts              # Lobsters fetch + transform
│   │   │   ├── cache.ts                 # 内存缓存 + stale-while-revalidate
│   │   │   └── queueFile.ts             # Markdown 队列文件读写
│   │   ├── middleware/
│   │   │   └── rateLimit.ts             # 简单限流
│   │   ├── types.ts                     # 后端类型
│   │   └── index.ts                     # Express 入口
│   ├── package.json
│   └── tsconfig.json
│
├── scripts/
│   ├── probe-sources.mjs                # 已有：probe 脚本
│   └── PROBE-RESULTS.md                 # 已有：probe 报告
│
├── .gitignore
└── README.md
```

## 3. 组件树 & 路由

```
<App>
  <Router>
    <Header />
    <Routes>
      <Route path="/" element={<FeedGrid />}>
        <!-- FeedGrid 包含三个 CardColumn -->
        <CardColumn source="hn" />
        <CardColumn source="oss" />
        <CardColumn source="lobsters" />
      </Route>
      <Route path="/queue" element={<QueueView />} />
    </Routes>
    <Footer />
  </Router>
</App>
```

### 组件职责

| 组件 | 职责 | 状态 |
|------|------|------|
| `App` | 路由容器，全局错误边界 | — |
| `FeedGrid` | 调用 `useFeed` hook；三列 CSS Grid 布局；协调加载/错误/数据态 | loading / ready / partial-error / all-error |
| `CardColumn` | 渲染单列标题 + 卡片列表；展开/折叠 | 继承父状态 |
| `NewsCard` | 单条资讯：标题（可点击）、score、来源标签、保存按钮 | default / saved |
| `SaveButton` | 保存按钮 + 可选备注输入框；POST /api/queue | idle / saving / saved / error / duplicate |
| `SkeletonCard` | 3 个灰色占位卡片（加载态） | — |
| `DegradedColumn` | "数据加载失败，请稍后刷新"（超时/错误态） | — |
| `QueueView` | GET /api/queue → 渲染 pending 列表；支持删除 | loading / empty / has-items |
| `QueueItem` | 单条队列项：标题、来源、时间、删除按钮 | — |
| `Header` | 标题 + 右上角缓存提示（"上次更新：X 分钟前"） | — |
| `Footer` | 数据来源声明 | — |

## 4. 数据流

```
┌─────────────────────────────────────────────────────────┐
│ 浏览器 (React)                                           │
│                                                         │
│  useFeed hook                                           │
│    │                                                    │
│    ├─ fetch("/api/feed") ─────────────────────┐         │
│    │                                          │         │
│    ├─ 状态: loading → ready / partial-error   │         │
│    │                                          │         │
│    └─ 自动刷新：页面聚焦时检查缓存时效          │         │
│                                                         │
│  保存按钮                                               │
│    └─ fetch("/api/queue", { method: "POST" }) ──┐       │
│                                                  │       │
└──────────────────────────────────────────────────┼───────┘
                                                   │
┌──────────────────────────────────────────────────┼───────┐
│ Express 后端 (Railway / localhost:3001)          │       │
│                                                  ▼       │
│  GET /api/feed                                           │
│    │                                                     │
│    ├─ 1. 检查 cache.get()                                │
│    ├─ 2. 若缓存新鲜 → 直接返回 { cached: true }           │
│    ├─ 3. 若缓存过期 → 返回旧数据 + 异步刷新               │
│    ├─ 4. 无缓存 → Promise.allSettled([                    │
│    │        hnAlgolia.fetch(),    // AbortController 15s │
│    │        ossInsight.fetch(),   // AbortController 15s │
│    │        lobsters.fetch()      // AbortController 15s │
│    │   ])                                                │
│    └─ 5. cache.set(result); 返回统一 JSON                 │
│                                                          │
│  POST /api/queue                                         │
│    ├─ 1. 检查 QUEUE_PATH 环境变量（空 = 队列禁用）        │
│    ├─ 2. 检查 URL 是否已在队列中                         │
│    ├─ 3. 追加 Markdown 行到 AI-Radar-Queue.md             │
│    └─ 4. 返回 { success: true }                          │
│                                                          │
│  GET /api/queue                                          │
│    └─ 读取并解析 Markdown → 返回 pending 条目 JSON        │
│                                                          │
│  DELETE /api/queue/:id                                    │
│    └─ 从 Markdown 文件中移除指定条目                      │
│                                                          │
└──────────────────────────────────────────────────────────┘
```

### useFeed Hook 设计

```typescript
// hooks/useFeed.ts
interface UseFeedResult {
  data: FeedResponse | null;
  loading: boolean;
  errors: Record<SourceName, string | null>;  // 从 SourceFeed 推导：Array.isArray(s) ? null : s.error
  lastUpdated: Date | null;
  isStale: boolean;
  refresh: () => void;
}

function useFeed(): UseFeedResult {
  // 1. 挂载时 fetch /api/feed
  // 2. 若返回 cached: true → 显示 + 30min 后自动标记 isStale
  // 3. 页面 regain focus 时检查 isStale → 自动 refresh
  // 4. refresh 时保持旧数据显示，静默更新
}
```

## 5. API 契约

### 5.1 类型定义（前后端共享）

```typescript
// types/index.ts（前端和后端各自维护一份，内容一致）

type SourceName = 'HN' | 'OSS' | 'Lobsters';

interface FeedItem {
  id: string;             // 源内唯一 ID（HN: objectID, OSS: repo_name, Lobsters: short_id）
  title: string;          // 标题（OSS 为 "owner/repo"）
  url: string;            // 原文链接（可直接跳转）
  score: number;          // 统一指标（HN: points, OSS: stars, Lobsters: score）
  source: SourceName;
  // 源特有字段
  description?: string;   // OSS: repo 描述
  language?: string;      // OSS: 编程语言
  comments?: number;      // Lobsters: 评论数
  tags?: string[];        // Lobsters: 标签列表
}

// 单源结果：成功返回数组，失败返回 error 对象
type SourceFeed = FeedItem[] | { error: string };

interface FeedResponse {
  hn: SourceFeed;
  oss: SourceFeed;
  lobsters: SourceFeed;
  cached: boolean;
  lastUpdated: string;    // ISO 8601
}

interface QueueEntry {
  id: string;             // 从 Markdown 行解析出的唯一标识（URL hash 或行号）
  title: string;
  url: string;
  source: SourceName;
  metric: string;         // 原始指标字符串，如 "234pts"
  capturedAt: string;
  note?: string;
  status: 'pending' | 'ingested' | 'skipped';
  wikiLink?: string;      // ingest 后回链
}

interface QueueResponse {
  entries: QueueEntry[];
  total: number;
}

interface SaveRequest {
  title: string;
  url: string;
  source: SourceName;
  metric: string;
  note?: string;
}
```

### 5.2 API 端点

| 方法 | 路径 | 请求体 | 响应 | 说明 |
|------|------|--------|------|------|
| `GET` | `/api/feed` | — | `FeedResponse` | 获取三源聚合数据 |
| `GET` | `/api/queue` | — | `QueueResponse` | 获取 pending 队列 |
| `POST` | `/api/queue` | `SaveRequest` | `{ success: boolean; error?: string }` | 保存到队列 |
| `DELETE` | `/api/queue/:id` | — | `{ success: boolean }` | 删除队列条目 |

## 6. 缓存实现（stale-while-revalidate）

```typescript
// services/cache.ts

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

class FeedCache {
  private cache: Map<string, CacheEntry<FeedResponse>> = new Map();
  private readonly TTL = 20 * 60 * 1000; // 20 分钟
  private refreshing = false;            // 防止并发刷新

  get(): CacheState {
    const entry = this.cache.get('feed');
    if (!entry) return { state: 'miss' };
    
    const age = Date.now() - entry.timestamp;
    if (age < this.TTL) return { state: 'fresh', data: entry.data };
    
    return { state: 'stale', data: entry.data };
  }

  set(data: FeedResponse): void {
    this.cache.set('feed', { data, timestamp: Date.now() });
  }

  // GET /api/feed 的处理流程：
  // 
  // const cacheState = cache.get();
  // if (cacheState.state === 'fresh') {
  //   return res.json({ ...cacheState.data, cached: true });
  // }
  // 
  // // stale 或 miss → 返回旧数据（如有）并异步刷新
  // if (cacheState.state === 'stale') {
  //   res.json({ ...cacheState.data, cached: true });
  //   refreshInBackground();
  // } else {
  //   // miss → await 刷新再返回
  //   const data = await refreshNow();
  //   res.json({ ...data, cached: false });
  // }
}

type CacheState = 
  | { state: 'miss' }
  | { state: 'fresh'; data: FeedResponse }
  | { state: 'stale'; data: FeedResponse };
```

**关键行为**：
- 缓存**永远**是"过期了先返回旧的，再异步更新"，除非冷启动无缓存
- `refreshing` 锁防止多个请求同时触发刷新
- 不持久化到磁盘（进程重启 → 冷启动，可接受）

## 7. 三源 Fetch 策略

```typescript
// 伪代码
async function fetchAllSources(): Promise<{ hn: SourceFeed; oss: SourceFeed; lobsters: SourceFeed }> {
  const results = await Promise.allSettled([
    fetchWithTimeout(HN_ALGOLIA_URL, 15000),
    fetchWithTimeout(OSS_INSIGHT_URL, 15000),
    fetchWithTimeout(LOBSTERS_URL, 15000),
  ]);

  return {
    hn: unwrapResult(results[0], transformHN),
    oss: unwrapResult(results[1], transformOSS),
    lobsters: unwrapResult(results[2], transformLobsters),
  };
}

function unwrapResult<T>(
  result: PromiseSettledResult<Response>,
  transform: (data: any) => T[]
): T[] | { error: string } {
  if (result.status === 'rejected') {
    return { error: result.reason.message || '请求超时' };
  }
  if (!result.value.ok) {
    return { error: `上游返回 ${result.value.status}` };
  }
  try {
    return transform(await result.value.json());
  } catch {
    return { error: '数据解析失败' };
  }
}
```

### 各源 Transform 逻辑

| 源 | 原始字段 → FeedItem |
|----|---------------------|
| HN Algolia | `{ objectID → id, title, url, points → score, source: 'HN' }` |
| OSS Insight | `{ repo_name → id + title, description, url: "https://github.com/" + repo_name, stars → score, language, source: 'OSS' }` |
| Lobsters | `{ short_id → id, title, url, score, comment_count → comments, tags, source: 'Lobsters' }` |

> **Lobsters 字段名注意**：实际 JSON 字段名可能是 `comment_count` 或 `comments`，实现时先 `console.log` 确认再映射。

**Endpoint 完整 URL**（实现时直接复制，无需翻 probe 报告）：

```typescript
const HN_ALGOLIA_URL = 'https://hn.algolia.com/api/v1/search?query=AI+OR+LLM+OR+GPT+OR+OpenAI+OR+Claude&tags=story&hitsPerPage=30';
const OSS_INSIGHT_URL = 'https://api.ossinsight.io/q/trending-repos?period=past_24_hours&language=All';
const LOBSTERS_URL = 'https://lobste.rs/t/ai.json';
```

**HN Algolia 特殊处理**：部分 hit 的 `url` 字段可能为 `null`（Ask HN / Show HN 等无外链的帖子），此时 fallback 为 `https://news.ycombinator.com/item?id=${objectID}`。

## 8. 队列文件 I/O

### 8.1 路径配置

```bash
# .env (本地)
QUEUE_PATH=D:\Obsidian\Inbox\AI-Radar-Queue.md

# Railway 环境变量 (Day 19-21)
QUEUE_PATH=   # 空值 → 队列功能禁用
```

### 8.2 文件结构（由后端维护）

```markdown
# AI Radar — 待入库队列

> 触发词：「处理 Inbox 队列」

## pending

- [ ] [Claude introduces MCP Skills](https://example.com) — HN (234pts) | 2026-05-27 14:30
  > 值得看 MCP 的设计哲学

## ingested

- [x] [Why we moved from vector DB](https://example.com) — Lobsters (78pts) | 2026-05-27
  → [[wiki/concepts/Postgres-vs-VectorDB]]
```

### 8.3 读写逻辑（`queueFile.ts`）

```
读：
  1. fs.readFileSync(QUEUE_PATH, 'utf-8')
  2. 正则匹配 ## pending 到 ## ingested 之间的内容
  3. 按行解析 - [ ] [title](url) — SOURCE (metric) | datetime
  4. 解析缩进的 > note
  5. 返回 QueueEntry[]

写（追加）：
  1. 读整个文件到字符串
  2. 找到 ## pending 标题行位置
  3. 在下一个 ## 标题前插入新行
  4. fs.writeFileSync 写回

删除：
  1. 读整个文件到字符串
  2. 按行 split
  3. 找到匹配 URL 的 - [ ] 行 → 删除该行 + 其缩进的 > note 行
  4. fs.writeFileSync 写回  
```

### 8.4 防重复检查

```typescript
// POST /api/queue 时：
const existing = entries.find(e => e.url === req.body.url);
if (existing) {
  return res.status(409).json({ 
    success: false, 
    error: '已在队列中' 
  });
}
```

### 8.5 状态模型（MVP 两区制）

**MVP 只有两个区**：`## pending` 和 `## ingested`。不引入 `## ingesting` 中间区。

Claudian 处理流程（"处理 Inbox 队列"触发时）：
1. 读取 `## pending` 下的所有 `- [ ]` 条目
2. 逐个 WebFetch 原文 → 建 concept → 更新 index
3. 成功：`[ ]` → `[x]`，追加 `→ [[wiki page]]` 回链，整行移到 `## ingested` 区
4. 失败（链接打不开 / 内容不值得入库）：`[ ]` → `[x]`，追加 `> skipped: 理由`，留在 pending 区（下次批处理时跳过 `[x]`）
5. 单用户场景，不存在并发竞争

## 9. 错误处理矩阵

| 场景 | 后端行为 | 前端展示 |
|------|---------|---------|
| 单源超时（15s） | `Promise.allSettled` → 该源 `{ error: "请求超时" }` | 该列显示 `DegradedColumn`；其余列正常 |
| 单源 HTTP 错误（4xx/5xx） | 同上 `{ error: "上游返回 500" }` | 同上 |
| 单源 JSON 解析失败 | 同上 `{ error: "数据解析失败" }` | 同上 |
| 三源全部失败 | 返回 `{ hn: {error}, oss: {error}, lobsters: {error} }` | 全页错误 + "刷新重试"按钮 |
| 缓存新鲜 | 直接返回，不请求上游 | 正常展示 + "上次更新：X 分钟前" |
| 缓存过期 + 上游全部失败 | 返回旧缓存数据 | 正常展示 + "数据可能过期"提示 |
| 冷启动（无缓存） + 全部失败 | 500 | 全页错误 |
| 队列文件不存在 | 自动创建空模板 | — |
| 队列 URL 重复 | 409 | 提示"已在队列中" |
| 队列功能禁用（Railway） | 405 或错误提示 | 保存按钮置灰 + tooltip "部署模式下不可用" |

## 10. 前端状态管理

**不使用状态管理库。** 应用状态简单，React 内置 `useState` + `useEffect` 足够。

| 状态 | 位置 | 类型 |
|------|------|------|
| Feed 数据 | `useFeed` hook（`FeedGrid` 内调用） | 自定义 hook 管理 |
| 保存按钮状态 | `SaveButton` 组件内 | `useState<'idle' \| 'saving' \| 'saved' \| 'error'>` |
| 队列数据 | `QueueView` 组件内 | `useState<QueueEntry[]>` + `useEffect` fetch |
| 备注输入 | `SaveButton` 组件内 | `useState<string>` |

## 11. 降级 UI 状态表

| 状态 | CardColumn 渲染 | 条件 |
|------|----------------|------|
| **loading** | 3 个 `<SkeletonCard />` | `loading === true` |
| **ready** | N 个 `<NewsCard />`（含展开/折叠） | 数据正常返回 |
| **error** | 1 个 `<DegradedColumn />` | `errors[source] !== null` |
| **empty** | "暂无数据" | `data[source].length === 0` |

## 12. 构建 & 部署配置

### 12.1 Vercel（前端）

```json
// frontend/vercel.json
{
  "rewrites": [
    {
      "source": "/api/:path*",
      "destination": "https://ai-radar-api.railway.app/api/:path*"
    }
  ]
}
```

> **说明**：Vercel rewrites 将 `/api/*` 代理到 Railway 后端，避免前端直连跨域。本地开发时 Vite proxy 替代。

```typescript
// frontend/vite.config.ts
export default defineConfig({
  server: {
    proxy: {
      '/api': 'http://localhost:3001'  // 本地 dev → Express
    }
  }
});
```

### 12.2 Railway（后端）

```json
// backend/package.json
{
  "scripts": {
    "start": "tsx src/index.ts",
    "dev": "tsx watch src/index.ts"
  }
}
```

Railway 自动检测 `package.json` 中的 `start` 脚本，默认端口 `3001`（或 `PORT` 环境变量）。

### 12.3 环境变量

| 变量 | 本地值 | Railway 值 |
|------|--------|-----------|
| `PORT` | `3001` | Railway 自动分配 |
| `QUEUE_PATH` | `D:\Obsidian\Inbox\AI-Radar-Queue.md` | （空） |
| `CORS_ORIGIN` | `http://localhost:5173` | `https://ai-radar.vercel.app` |

## 13. 开发工作流

### Day 7-11：前端先行（Mock 数据）

1. Vite + React 脚手架
2. 用 Mock 数据（`scripts/probe-sources.mjs` 的 probe 输出）实现三列卡片
3. 实现骨架屏、降级 UI、展开/折叠
4. 实现 `/` 和 `/queue` 两个路由
5. 保存按钮先做 UI（调用尚未存在的 /api/queue）
6. 验收：三列卡片用 Mock 数据正常渲染；点击跳转；降级 UI 切换正常

### Day 12-15：后端接入

1. Express 脚手架
2. 实现三源 fetch + transform（可以直接复用 probe 脚本逻辑）
3. 实现 cache.ts
4. 实现 queueFile.ts + 路由
5. 前端切换到真实 API（改 Vite proxy 指向 localhost:3001）
6. 验收：Tier 0 全部通过

### Day 16-18：联调 + 打磨

1. 缓存命中/过期/冷启动三种路径测试
2. 超时模拟（临时改 timeout 为 100ms 验证降级）
3. 队列保存 + 删除 + 防重复测试
4. CSS 细节打磨

### Day 19-21：部署

1. `frontend/` 推 GitHub → Vercel 自动部署
2. `backend/` 部署到 Railway
3. Vercel rewrites 配置指向 Railway
4. 验收：Tier 1 全部通过

## 14. 不做（Tech Design 确认）

以下在 PRD 中标记为不做，此处再次确认无相关设计：

- ❌ 数据库/ORM → 全部用内存 Map + Markdown 文件
- ❌ 定时任务/cron → 被动缓存 + 页面聚焦时检查
- ❌ UI 组件库 → CSS Modules 手写
- ❌ 状态管理库 → React 内置 hooks
- ❌ 认证/用户系统 → 无
- ❌ 日志系统 → `console.log` 足够（单用户场景）
- ❌ 正文抓取/LLM → 不实现（Claudian ingest 阶段才做）

## 附录 B：与 PRD 的对应关系

| PRD 功能 | Tech Design 对应 |
|----------|-----------------|
| F1 三源卡片列 | §3 组件树、§4 useFeed hook、§7 三源 fetch |
| F2 保存到队列 | §5.2 POST /api/queue、§8 队列文件 I/O |
| F2.1 队列状态机 | §8.5 状态模型（两区制 + Claudian 处理流程） |
| F3 降级 UI | §9 错误处理矩阵、§11 降级 UI 状态表 |
| F4 队列查看页 | §3 QueueView 组件、§5.2 GET /api/queue |
| 缓存 | §6 缓存实现 |
| 部署双阶段（本地/公网） | §12.3 环境变量、§13 开发工作流 |
| Tier 0 验收（Day 18） | §13 Day 16-18 联调 |
| Tier 1 验收（Day 21） | §13 Day 19-21 部署 |
| 飞轮成功判据 | §8 队列文件 I/O（Claudian 读取路径） |
| 附录 A 三源 Endpoint | §7 Endpoint 完整 URL |
| 不做（MVP）列表 | §14 不做确认 |
