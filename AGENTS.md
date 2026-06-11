# AGENTS.md — AI Radar

> 给 Cursor 看的。每次对话开始时加载，确保你理解项目全貌、当前阶段、以及怎么干活。

## 1. 这是个什么项目

**AI Radar**：一个极简 AI 行业动态看板。一屏三列卡片展示 HN 热议、开源趋势、社区讨论，点击直达原文。还有一个"保存到队列"功能，把值得深读的条目写进 Obsidian vault，供知识库助手 Claudian 后续 ingest。

## 2. 技术栈


| 层    | 选型                      | 版本       | 备注                  |
| ---- | ----------------------- | -------- | ------------------- |
| 前端   | React + TypeScript      | 18+      | Vite 5+ 构建          |
| 样式   | CSS Modules             | —        | 无 UI 库依赖            |
| 路由   | React Router v6         | 6+       | 仅 `/` 和 `/queue`    |
| 后端   | Express (Node.js)       | 4+       | tsx 运行              |
| HTTP | 原生 fetch                | Node 18+ | 后端也用 fetch，不装 axios |
| 超时   | AbortController         | —        | 原生 API              |
| CORS | `cors` middleware       | —        |                     |
| 部署   | Vercel（前端）+ Railway（后端） | —        | 免费档                 |


**绝对不装**：状态管理库（Redux/Zustand）、UI 组件库（MUI/Antd）、数据库（PostgreSQL/MongoDB）、ORM、定时任务库、axios。

## 3. 项目结构

```
d:\Andy Project\Trending_topics\
├── frontend/                    # Vercel 部署
│   ├── src/
│   │   ├── components/          # App, FeedGrid, CardColumn, NewsCard, SaveButton,
│   │   │                        # SkeletonCard, DegradedColumn, QueueView, QueueItem,
│   │   │                        # Header, Footer
│   │   ├── hooks/
│   │   │   └── useFeed.ts       # feed 获取 + 缓存状态 + 自动刷新
│   │   ├── types/
│   │   │   └── index.ts         # 前后端共享类型
│   │   ├── api/
│   │   │   └── client.ts        # fetch 封装
│   │   ├── styles/              # *.module.css
│   │   ├── main.tsx
│   │   └── App.tsx
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts           # 含 proxy → localhost:3001
│   └── vercel.json              # rewrites /api/* → Railway
│
├── backend/                     # Railway 部署（本地 dev 也在 localhost:3001）
│   ├── src/
│   │   ├── routes/
│   │   │   ├── feed.ts          # GET /api/feed
│   │   │   └── queue.ts         # GET /api/queue, POST /api/queue, DELETE /api/queue/:id
│   │   ├── services/
│   │   │   ├── hnAlgolia.ts     # fetch + transform HN Algolia
│   │   │   ├── ossInsight.ts    # fetch + transform OSS Insight
│   │   │   ├── lobsters.ts      # fetch + transform Lobsters
│   │   │   ├── cache.ts         # 内存缓存 + stale-while-revalidate
│   │   │   └── queueFile.ts     # Markdown 队列文件读写
│   │   ├── middleware/
│   │   │   └── rateLimit.ts     # 30 req/min/IP
│   │   ├── types.ts
│   │   └── index.ts             # Express 入口
│   ├── .env.example             # QUEUE_PATH=..., CORS_ORIGIN=...
│   ├── package.json
│   └── tsconfig.json
│
├── scripts/
│   ├── probe-sources.mjs        # 已有：数据源验证脚本（不要删）
│   └── PROBE-RESULTS.md         # 已有：验证报告
├── AGENTS.md                    # 这个文件
└── README.md
```

## 4. 当前项目阶段

**Step 5/5 — Build（Day 7 起）。前四步已完成，进入编码。**

已完成的文档（只读参考）：

- `d:\Obsidian\姜学长\RESEARCH-AI-Radar.md` — 为什么选这三个源、probe 结果
- `d:\Obsidian\姜学长\PRD-AI-Radar.md` — 功能边界、验收标准
- `d:\Obsidian\姜学长\TECH-DESIGN-AI-Radar.md` — 完整技术方案（类型、缓存、错误矩阵、部署配置）。**这是你的主要参考文档。**

## 5. 开发工作流

### Design Direction（所有 CSS 以此为基准）

**总体气质**：开发者工具仪表盘，不是 SaaS landing page。像 HN / Lobsters / GitHub 的克制，不要 Dashboard 模板的浮夸。

**禁止清单**（出现任一条 = 不合格）：
- ❌ 蓝紫渐变（`linear-gradient`）
- ❌ 圆角 > 4px
- ❌ box-shadow 模糊半径 > 4px
- ❌ 主色用 `#6366f1` / `#8b5cf6` 及同类紫色系
- ❌ emoji 装饰、illustration 空状态图
- ❌ 大号圆角 pill 按钮
- ❌ 列标题 32px 居中大标题
- ❌ 骨架屏 linear-gradient 扫光动画
- ❌ logo 墙、hero 区、「Welcome to AI Radar」大标题
- ❌ 三列顶部大图标

**CSS 变量**（在 `:root` 锁死，所有组件引用这些变量）：

```css
:root {
  --bg: #0d1117;
  --card-bg: #161b22;
  --border: #30363d;
  --text: #e6edf3;
  --text-muted: #8b949e;
  --radius: 2px;
  --shadow: none;
  --font-body: system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-mono: ui-monospace, "Cascadia Mono", "SF Mono", monospace;
  --color-hn: #ff6600;
  --color-oss: #2ea44f;
  --color-lobsters: #b43c3c;
  --link: #58a6ff;
  --saved: #3fb950;
}
```

**字体**：
- 正文/标题：`system-ui`（不加载 Web Font）
- 标签/score/数字：`ui-monospace` + `font-variant-numeric: tabular-nums`（数字等宽对齐）
- 列标题：同正文，仅 `font-weight: 600` + `letter-spacing: 0.02em`，不单独换字体
- Day 16 若仍不满意，再加 *一种* 字体（如列标题换 Charter），MVP 不折腾

**页面结构**（只此三样，不加别的东西）：
```
┌─ 顶栏：AI Radar（左）+ 上次更新：X 分钟前（右）─────────┐
│  HN 热议         │  开源趋势         │  社区讨论          │
│  卡片 卡片 卡片   │  卡片 卡片 卡片   │  卡片 卡片 卡片     │
│  ...             │  ...             │  ...              │
└─ 底栏：数据来自各平台公开接口，非官方产品 ───────────────┘
```

**卡片**：
- 左对齐标题（`line-clamp: 2`，超长 `…`）+ 右侧 score 右对齐
- OSS 描述最多 1 行 muted 小字，别撑高卡片
- 列间 `border-right: 1px solid var(--border)`（最后一列去掉）
- hover：2px 左边框 + 箭头 `→` 淡入，不整卡变色
- 间距用 `gap`，不用 `margin`

**链接样式**：标题链接 `color: var(--text)`（不用浏览器默认蓝），hover 时 `color: var(--link)` 微亮 + 左边框/箭头，不要下划线

**来源标签**：小号等宽、引用 CSS 变量——
- HN `var(--color-hn)` / OSS `var(--color-oss)` / Lobsters `var(--color-lobsters)`

**保存按钮**（最容易暴露 AI 味，特别注意）：
- 默认：文字链 `保存`（muted 色，无背景无边框）
- hover：下划线或左边框，不换色
- 已保存：文字变 `已保存`，`color: var(--saved)`（非 Material `#4caf50`）
- 已重复（409）：`已在队列中`，灰色，无红色 alert 框
- 备注：点击 `+ 备注` 展开一个小 textarea，不要弹 modal

**骨架屏**：纯色块（`var(--card-bg)`）+ `opacity` 脉冲（`animation: pulse 1.5s ease-in-out infinite`），不用 `linear-gradient` 扫光。

**错误/降级列**：muted 文案 + `1px dashed var(--border)`，无红色大图标、无 retry 大按钮（「刷新」用文字链）。

**Queue 页**（`/queue`）：与 feed 共用 CSS 变量，列表行复用卡片 `var(--border)` 边框样式，不另起一套 UI。

**响应式**（MVP 只一条断点，Day 7-11 桌面优先）：
- `≥ 1024px`：三列等宽 `grid-template-columns: repeat(3, minmax(0, 1fr))`，列内 `min-width: 0` 防撑破
- `< 1024px`：单列堆叠，顺序 HN → OSS → Lobsters，不横向挤三列
- 在 FeedGrid 留一个 CSS 变量入口，Day 16 再调

**Build 完 CSS 后自检**（Cursor 逐条过）：
- [ ] 页面里没有 `gradient`
- [ ] 没有 `border-radius > 4px`
- [ ] 没有 `box-shadow` 模糊半径 > 4px
- [ ] 没有 emoji 装饰、没有 illustration
- [ ] 主色不是紫色系（`#6366f1` / `#8b5cf6`）
- [ ] 按钮不是大号圆角 pill
- [ ] 列标题不是 32px 居中
- [ ] 骨架屏不是 shimmer 扫光

### Day 7-11：前端先行（Mock 数据）

目标：三列卡片能看、降级 UI 能切换、保存按钮有 UI。

1. `npm create vite@latest frontend -- --template react-ts`
2. 安装依赖：`react-router-dom`
3. 用 Mock 数据（下面 §7 贴了三源的示例 JSON）实现：
  - `FeedGrid`：三列 CSS Grid，每列一个 `CardColumn`
  - `CardColumn`：列标题 + 15 条上限 + "展开更多"
  - `NewsCard`：标题可点击、score、来源标签、`SaveButton`
  - `SaveButton`：idle → saving → saved / duplicate（409 时展示"已在队列中"） + 可选备注输入框
  - `SkeletonCard`：灰色占位卡片，3 个一组
  - `DegradedColumn`：单列错误提示
4. 降级 UI 手动切换测试：通过 props 传入 error 模拟超时
5. 实现 `/` 和 `/queue` 两个路由
6. `QueueView` 先用 Mock 数组渲染
7. Day 11 验收：三列 Mock 数据正常渲染；展开折叠正常；降级 UI 切换正常

**本阶段不要接后端。所有数据硬编码在前端。**

### Day 12-15：后端接入

目标：三源真实数据 + 缓存 + 队列读写。

1. 初始化 `backend/`：Express + tsx
2. 安装依赖：`express`, `cors`
3. 实现三个 service（见 §7 三源 fetch）：
  - 每个 service 负责：fetch → transform → 返回 `FeedItem[]`
  - transform 逻辑见 §7
4. 实现 `cache.ts`（见 §8 缓存）：
  - 20 分钟 TTL
  - stale-while-revalidate（过期 → 先返旧数据 → 异步刷新）
  - `refreshing` 锁防并发
5. 实现 `GET /api/feed`：
  - `Promise.allSettled` 并行三源
  - 统一返回 `{ hn: SourceFeed, oss: SourceFeed, lobsters: SourceFeed, cached, lastUpdated }`
6. 实现 `queueFile.ts`（见 §9 队列）：
  - 读：从 `QUEUE_PATH` 读文件，解析 `## pending` 区的 `- [ ]` 条目
  - 写（追加）：在 `## pending` 标题后插入新行
  - 删：按 URL 匹配删除条目
  - 队列格式：`- [ ] [标题](URL) — 来源 (指标) | YYYY-MM-DD HH:mm`
  - 带备注：下一行缩进 `> 备注内容`
7. 实现 `POST /api/queue`、`GET /api/queue`、`DELETE /api/queue/:id`
8. 前端切换到真实 API：
  - `vite.config.ts` proxy `/api` → `http://localhost:3001`
  - 替换 Mock 数据为 `useFeed` hook
9. Day 15 验收：Tier 0 标准全部通过

### Day 16-18：联调 + 打磨

目标：缓存三条路径测完、降级真实触发、CSS 收尾。

1. 缓存命中 → 页面秒开
2. 缓存过期 → 旧数据展示 + 静默刷新
3. 冷启动 → loading 态 → 数据到位
4. 超时模拟：临时改 timeout 为 100ms 验证降级
5. 队列：保存 → 检查文件 → 删除 → 防重复
6. CSS 细节：落实 §5 Design Direction 的响应式断点 + hover 态微调
7. Day 18 验收：Tier 0 全部通过

### Day 19-21：部署

目标：公网可访问。

1. Vercel：`frontend/` 推 GitHub → 自动部署
2. Railway：`backend/` 部署
3. Vercel `vercel.json` rewrites 指向 Railway URL
4. Railway 环境变量 `QUEUE_PATH` 留空（队列禁用，按钮置灰）
5. Day 21 验收：Tier 1 全部通过

## 6. 类型定义

前后端 `types/index.ts` 和 `types.ts` 各自维护一份，但内容必须一致：

```typescript
type SourceName = 'HN' | 'OSS' | 'Lobsters';

interface FeedItem {
  id: string;
  title: string;
  url: string;
  score: number;
  source: SourceName;
  description?: string;   // OSS
  language?: string;      // OSS
  comments?: number;      // Lobsters
  tags?: string[];        // Lobsters
}

// 单源成功返回数组，失败返回 { error: string }
type SourceFeed = FeedItem[] | { error: string };

interface FeedResponse {
  hn: SourceFeed;
  oss: SourceFeed;
  lobsters: SourceFeed;
  cached: boolean;
  lastUpdated: string;  // ISO 8601
}

interface QueueEntry {
  id: string;
  title: string;
  url: string;
  source: SourceName;
  metric: string;
  capturedAt: string;
  note?: string;
  status: 'pending' | 'ingested' | 'skipped';
  wikiLink?: string;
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

## 7. 三源 fetch 规格

### Endpoint

```typescript
const HN_ALGOLIA_URL = 'https://hn.algolia.com/api/v1/search?query=AI+OR+LLM+OR+GPT+OR+OpenAI+OR+Claude&tags=story&hitsPerPage=30';
const OSS_INSIGHT_URL = 'https://api.ossinsight.io/q/trending-repos?period=past_24_hours&language=All';
const LOBSTERS_URL = 'https://lobste.rs/t/ai.json';
```

全部 GET、无需 API Key、返回 JSON。

### Transform 规则


| 源           | 原始字段 → FeedItem                                                                                                                 |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------- |
| HN Algolia  | `objectID → id`, `title`, `url`, `points → score`, `source: 'HN'`                                                               |
| OSS Insight | `repo_name → id + title`, `description`, `url: "https://github.com/" + repo_name`, `stars → score`, `language`, `source: 'OSS'` |
| Lobsters    | `short_id → id`, `title`, `url`, `score`, `comment_count → comments`, `tags`, `source: 'Lobsters'`                              |


### 注意事项

- **HN url 为空**：部分 hit 的 `url` 为 null，fallback `https://news.ycombinator.com/item?id=${objectID}`
- **Lobsters comment_count**：probe 已确认字段名为 `comment_count`，直接用。若异常再 `console.log` 排查
- **超时**：每个源单独 `AbortController`，15 秒
- **并行**：`Promise.allSettled`，不串行
- **单源失败**：返回 `{ error: "请求超时" }`，不抛异常，让其他源正常返回

### Mock 数据（Day 7-11 前端用）

```typescript
const MOCK_FEED: FeedResponse = {
  hn: [
    { id: '1', title: 'Claude introduces MCP Skills — a new way to extend AI', url: 'https://example.com/1', score: 234, source: 'HN' },
    { id: '2', title: 'Show HN: I built a local-first vector search engine', url: 'https://example.com/2', score: 189, source: 'HN' },
    { id: '3', title: 'Why we moved from vector DB back to Postgres', url: 'https://example.com/3', score: 156, source: 'HN' },
  ],
  oss: [
    { id: 'langchain-ai/langgraph', title: 'langchain-ai/langgraph', description: 'Build resilient language agents as graphs', url: 'https://github.com/langchain-ai/langgraph', score: 1200, source: 'OSS', language: 'Python' },
    { id: 'anthropics/claude-code', title: 'anthropics/claude-code', description: 'Claude Code CLI tool', url: 'https://github.com/anthropics/claude-code', score: 890, source: 'OSS', language: 'TypeScript' },
  ],
  lobsters: [
    { id: 'abc123', title: 'On the design of MCP — what works and what does not', url: 'https://example.com/4', score: 78, source: 'Lobsters', comments: 23, tags: ['ai', 'protocols'] },
    { id: 'def456', title: 'Lessons from running LLMs in production for a year', url: 'https://example.com/5', score: 65, source: 'Lobsters', comments: 18, tags: ['ai', 'practices'] },
  ],
  cached: false,
  lastUpdated: new Date().toISOString(),
};
```

## 8. 缓存实现

```typescript
// services/cache.ts — 伪代码，实现时保持相同逻辑

class FeedCache {
  private cache = new Map();
  private TTL = 20 * 60 * 1000; // 20 分钟
  private refreshing = false;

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
}
```

**GET /api/feed 处理流程**：

1. 调用 `cache.get()`
2. `state === 'fresh'` → 直接返回 `{ ...data, cached: true }`
3. `state === 'stale'` → 返回旧数据 + `cached: true`，然后异步触发刷新（检查 `refreshing` 锁）
4. `state === 'miss'` → 阻塞等待 `Promise.allSettled` 三源，`cache.set()`，返回 `{ ...data, cached: false }`

**缓存不持久化**。进程重启 = 冷启动，可接受。

## 9. 队列文件格式

`QUEUE_PATH` 环境变量指向 `D:\Obsidian\Inbox\AI-Radar-Queue.md`（本地 dev）。Railway 上该变量为空 → 队列功能受限：


| 端点                      | QUEUE_PATH 有效（本地）  | QUEUE_PATH 为空（Railway）              |
| ----------------------- | ------------------ | ----------------------------------- |
| `GET /api/queue`        | 读取文件，返回 pending 条目 | 返回 `{ entries: [], total: 0 }`（不报错） |
| `POST /api/queue`       | 追加条目到文件            | 返回 405 `{ error: "队列不可用" }`         |
| `DELETE /api/queue/:id` | 删除文件中的条目           | 返回 405                              |


前端：检测到队列不可用时，保存按钮置灰 + tooltip 提示。

### 文件结构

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

### 读写规则

- **读**：解析 `## pending` 到 `## ingested` 之间所有 `- [ ]` 行 → 提取 title/url/source/metric/datetime → 可选备注从缩进 `>` 行提取
- **写（追加）**：在 `## pending` 标题后、下一个 `##` 标题前，插入新 `- [ ]` 行 + 可选 `> 备注` 行
- **删**：按 URL 匹配找到 `- [ ]` 行，连同其 `>` 备注行一起删
- **metric 格式**：HN/Lobsters → `{score}pts`（如 `234pts`）；OSS → `{stars}★`（如 `1200★`）。前端 SaveButton 提交时拼接，确保队列文件可读、Claudian 解析一致
- **防重复**：POST 时全文搜索目标 URL，已有则返回 409
- **Claudian ingest 后**：`[ ]` → `[x]`，追加 `→ [[wiki page]]`，整行移入 `## ingested`
- **Claudian skip 时**：`[ ]` → `[x]`，追加 `> skipped: 原因`，留在 pending

## 10. 前端状态管理

**不用状态库。** React `useState` + `useEffect`。


| 状态      | 位置              | 说明                                          |
| ------- | --------------- | ------------------------------------------- |
| Feed 数据 | `useFeed` hook  | `FeedGrid` 调用；loading / data / errors       |
| 保存按钮    | `SaveButton` 组件 | `idle → saving → saved / duplicate / error` |
| 队列数据    | `QueueView` 组件  | `useEffect` fetch `/api/queue`              |
| 备注输入    | `SaveButton` 组件 | 可选字段                                        |


### useFeed 关键逻辑

```typescript
function useFeed(): {
  data: FeedResponse | null;
  loading: boolean;
  errors: Record<SourceName, string | null>; // Array.isArray(hn) ? null : hn.error
  lastUpdated: Date | null;
  isStale: boolean;
  refresh: () => void;
}
```

- 挂载 → fetch `/api/feed`
- 若 `cached: true` → 30 分钟后 `isStale = true`
- 页面 regain focus → `isStale` 时自动 `refresh`
- `refresh` 保持旧数据显示，静默更新

## 11. 降级 UI

后端返回 `SourceFeed` 后，前端判断渲染：

```typescript
// CardColumn 伪代码
if (loading) return <SkeletonCard /> × 3;
if (!Array.isArray(sourceFeed)) return <DegradedColumn message={sourceFeed.error} />;
if (sourceFeed.length === 0) return <p>暂无数据</p>;
return sourceFeed.map(item => <NewsCard key={item.id} {...item} />);
```

**关键**：先 `Array.isArray()` 再 `.length`。`{ error: "..." }` 不是数组，直接 `.length` 会崩。

## 12. 环境变量


| 变量            | 本地值                                   | Railway 值                 |
| ------------- | ------------------------------------- | ------------------------- |
| `PORT`        | `3001`                                | Railway 分配                |
| `QUEUE_PATH`  | `D:\Obsidian\Inbox\AI-Radar-Queue.md` | （空）                       |
| `CORS_ORIGIN` | `http://localhost:5173`               | `https://你的项目.vercel.app` |


## 13. 部署配置

### Vite proxy（本地 dev）

```typescript
// vite.config.ts
export default defineConfig({
  server: {
    proxy: {
      '/api': 'http://localhost:3001'
    }
  }
});
```

### Vercel rewrites（生产）

```json
// vercel.json
{
  "rewrites": [
    { "source": "/api/:path*", "destination": "https://你的后端.railway.app/api/:path*" }
  ]
}
```

## 14. 验收标准

### Tier 0（Day 18，本地）

- 三列卡片正确渲染 HN / OSS / Lobsters 真实数据
- 任意单源超时 → 该列降级提示，其余正常
- 点击保存 → `AI-Radar-Queue.md` `## pending` 下新增 `- [ ] [标题](url) — 来源 (指标) | 时间`
- 缓存命中返回旧数据，过期后并行 fetch 最新
- 队列保存 + 删除 + 防重复均正常

### Tier 1（Day 21，公网）

- HTTPS 可访问
- 缓存命中 FCP < 3s；冷启动 < 8s + loading
- 至少 2 源真实数据（第 3 源降级不算失败）
- 页脚标注数据来源
- 公网队列保存不可用（预期行为）

## 15. 命令

```bash
# 前端
cd frontend
npm run dev        # 启动开发服务器 (localhost:5173)
npm run build      # 构建生产包
npm run preview    # 预览生产包

# 后端
cd backend
npm run dev        # tsx watch src/index.ts (localhost:3001)
npm start          # tsx src/index.ts (生产)
```

## 16. 关键约束（别踩）

- **不做**：正文抓取、LLM 摘要、数据库、定时任务、个性化推荐、用户系统、中文源、自动 ingest
- **队列只在本地 dev 写 Obsidian**：Railway 上 `QUEUE_PATH` 为空 → 行为见 §9 表格（GET 返回空数组，POST/DELETE 返回 405）
- **单源失败不拖垮全页**：优先保证页面可用，再追求数据完整
- **先 Mock 后接 API**：Day 7-11 不碰后端
- **类型以本文件和 Tech Design 为准**：PRD 是产品视角，类型定义这里为准
- **组件树**：FeedGrid 内用 `.map()` 生成三个 CardColumn，不要写成路由 children
- **队列文件若不存在**：后端自动创建带 `# AI Radar — 待入库队列` 标题 + `## pending` / `## ingested` 两区的空模板

