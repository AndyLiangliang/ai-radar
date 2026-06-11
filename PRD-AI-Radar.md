---
status: final
project: AI Radar — AI 资讯聚合看板
step: 2/5 PRD
created: 2026-05-27
updated: 2026-05-28
reviewed-by: Cursor
based-on: "[[姜学长/RESEARCH-AI-Radar]] v4.2"
next: "[[姜学长/TECH-DESIGN-AI-Radar]]"
---

# PRD：AI Radar

> Step 2。基于 RESEARCH v4.2（probes-verified）+ 飞轮三层定位。

## 产品边界

```
AI Radar（发现层）  →  Inbox Queue（缓冲层）  →  Wiki + Claudian（知识层）
 Discovery Layer         Buffer                    Knowledge + Processing
```

| 层 | 负责 | 不负责 |
|----|------|--------|
| **AI Radar** | 聚合展示三源 AI 资讯；一键"送审"到待入库队列 | 正文抓取、全文搜索、自动 ingest、个性化推荐 |
| **Inbox Queue** | 暂存你标记的条目（Obsidian Inbox Markdown 文件）；提供统一格式给 Claudian | 自动去重、自动入库 |
| **Wiki + Claudian** | 从队列读取 → fetch 原文 → 提取 concept → 更新索引 | 实时推荐、自动筛选 |

**核心原则：Radar 是进料口，不是飞轮本身。瓶颈在 intake（从发现到入库的摩擦），不在 display（聚合页好不好看）。**

## 用户故事

### P0（MVP 必须）

1. **浏览 AI 动态**：打开网页 → 一屏看到三列卡片（HN 热议 / 开源趋势 / 社区讨论）→ 点击标题跳转原文
2. **标记待入库**：看到值得研究的条目 → 点"保存"按钮 → 自动写入 Inbox 队列（带标题/链接/来源/时间戳）
3. **数据可靠**：任意单源请求超时 → 该列降级显示"数据加载失败"，其余正常
4. **队列批处理**：攒满 5-10 条 → 告诉 Claudian"处理 Inbox 队列" → 逐个 fetch 原文 → 建 concept → 更新 index

### P1（Tier 1）

1. **队列管理**：在页面上查看待入库队列，可删除误加的条目
2. **Claudian 摘要预览**：ingest 后 Claudian 在队列里写回一句摘要（如"已建 concept: [[wiki/concepts/MCP-Skills设计模式]]"）

### P2（Phase 2，21 天后）

1. Claudian 根据 wiki 缺口提示"这周该多关注哪类源"
2. ingest 时自动去重（URL 已存在于 wiki 的不重复建 concept，详见 Phase 2 路线）

## 功能清单

### F1：三源卡片列

| 列 | 数据源 | 卡片内容 | 条数上限 |
|----|--------|---------|---------|
| HN 热议 | HN Algolia Search | 标题（可点击）+ score + 来源标签 | 15 |
| 开源趋势 | OSS Insight | repo 名 + description + stars + 语言 | 15 |
| 社区讨论 | Lobsters /t/ai | 标题 + score + 评论数 + 标签 | 15 |

**展示规则**：
- 按源各自返回的实际条数展示，不强行三列对齐
- 每条标题可点击 → 新标签页打开原文
- 超出上限的条目折叠，点击"展开更多"显示

### F2：保存到待入库队列

**触发**：每条卡片右侧有一个"保存"按钮。旁边可选填一行备注（"为什么存这条？"）。

**行为**：
1. 点击 → 按钮变为"已保存"（视觉反馈），若填了备注一并写入
2. 后端 POST 到 `/api/queue`，写入 `D:\Obsidian\Inbox\AI-Radar-Queue.md`（Obsidian vault 内）
3. 不请求原文、不提取摘要、不触发 ingest

**为什么放 Obsidian vault 内？** Claudian 在 vault 里直接读文件，不需要跨系统传递队列数据。详见下方「队列存储与 Claudian 读取路径」。

**存储格式**（`D:\Obsidian\Inbox\AI-Radar-Queue.md`）：
```markdown
# AI Radar — 待入库队列

> 触发词：「处理 Inbox 队列」

## pending

- [ ] [Claude introduces MCP Skills](https://example.com) — HN (234pts) | 2026-05-27 14:30
  > 值得看 MCP 的设计哲学
- [ ] [langchain-ai/langgraph](https://github.com/langchain-ai/langgraph) — OSS (1200★) | 2026-05-27 14:32

## ingested

- [x] [Why we moved from vector DB to Postgres](https://example.com) — Lobsters (78pts) | 2026-05-27
  → [[wiki/concepts/Postgres-vs-VectorDB]]
```
**格式要求**：
- 条目格式：`- [ ] [标题](URL) — 来源 (指标) | 日期 时间`
- 若有备注 → 缩进 `> 备注内容`
- Claudian ingest 后 → `[ ]` 改为 `[x]`，追加 `→ [[wiki page]]` 回链

**防重复**：点击保存时检查 `url` 是否已在队列文件中（url 精确匹配）。已存在 → 提示"已在队列中"，不重复添加。

### F2.1：队列状态机

```
pending ──→ (Claudian "处理 Inbox 队列") ──→ ingested
            │
            └──→ skipped（你手动标记或 Claudian 判断不值得入库）
```

- `pending`：你从 Radar 保存的条目，等待批处理
- `ingested`：Claudian 已 fetch 原文并建 concept，标记 `[x]` + 回链 → 移入 `## ingested` 区
- `skipped`：链接打不开 / 内容不值得入库 — 不单独建区。Claudian 在 pending 区内将 `[ ]` 改为 `[x]` 并标注 `> skipped: 理由`。GET `/api/queue` 仅返回仍为 `- [ ]` 的条目

### F3：降级 UI

| 状态 | 展示 |
|------|------|
| 加载中 | 骨架屏（3 个灰色卡片占位） |
| 超时（15s） | 卡片降级为"数据加载失败，请稍后刷新" |
| 缓存命中 | 正常展示 + 右上角"上次更新：X 分钟前" |
| 冷启动（无缓存） | 三列并行加载 + "正在获取最新数据..." |

### F4：队列查看页（P1）

- 路由：`/queue`
- 展示所有 status=pending 的条目
- 可删除单条
- 显示总数："待处理：5 条"

## 技术方案

### 队列存储与 Claudian 读取路径（飞轮关键）

**本地开发阶段（Day 1-18）**：Express 直接写入 Obsidian vault。

```
d:\Andy Project\Trending_topics\    ← Express 后端
        │
        ├─ GET /api/feed → 请求 HN Algolia / OSS Insight / Lobsters
        └─ POST /api/queue → 写入
              │
              └──→ D:\Obsidian\Inbox\AI-Radar-Queue.md  ← Claudian 直接读取
```

**部署阶段（Day 19-21）**：Railway 部署后，Radar 降级为纯展示。部署前的队列已在本地 ingest 完毕，不需要 Railway ↔ vault 通信。

```
本地（Day 1-18）             →          公网（Day 19-21）
Radar + 队列 + ingest                   Radar 纯展示（Vercel + Railway）
飞轮闭环                                 星球同学可打开浏览
```

### 架构

```
浏览器 ─→ Vercel（React + TS 前端）
              │
              ├─ GET /api/feed ──→ Railway/本地 Express 后端
              │                        │
              │                        ├─ 并行 fetch: HN Algolia / OSS Insight / Lobsters
              │                        ├─ 内存缓存（20-30min，stale-while-revalidate）
              │                        └─ 返回统一 JSON: { hn: [...], oss: [...], lobsters: [...] }
              │
              ├─ POST /api/queue ──→ Express → 写入 D:\Obsidian\Inbox\AI-Radar-Queue.md
              │
              └─ React 路由 /queue ──→ 渲染队列查看页
```

### 关键技术决策

| 决策 | 方案 | 理由 |
|------|------|------|
| 数据获取 | Express 后端代理，`Promise.allSettled` 并行请求 | 不串行；单源挂不阻塞其他源 |
| 缓存 | 内存被动缓存 + stale-while-revalidate | 无 DB；缓存过期时先返回旧数据，再异步更新 |
| 超时 | 15s（Algolia 偶发 8s，留余量） | 基于 probe 实测 |
| **队列存储** | **Obsidian vault 内 Markdown**（`D:\Obsidian\Inbox\AI-Radar-Queue.md`） | Claudian 在 vault 里直接读；无需跨系统同步 |
| CORS | Express `cors` 中间件 + Vercel 域名白名单 | 前端不直连第三方 |

### 数据规范

后端统一返回格式（正常情况）：
```json
{
  "hn": [{ "id": "...", "title": "...", "url": "...", "score": 123, "source": "HN" }],
  "oss": [{ "id": "...", "title": "repo/name", "description": "...", "url": "...", "stars": 456, "language": "Python", "source": "OSS" }],
  "lobsters": [{ "id": "...", "title": "...", "url": "...", "score": 78, "comments": 12, "tags": ["ai"], "source": "Lobsters" }]
}
```
> **单源失败时**：该源字段为 `{ "error": "请求超时" }` 而非数组。前端按 `Array.isArray()` 判断渲染正常卡片还是降级 UI。完整类型定义见 [[姜学长/TECH-DESIGN-AI-Radar#51-类型定义前后端共享|Tech Design §5.1]]。

## 成功标准

### Tier 0（本地验收，Day 18）

- [ ] 三列卡片正确渲染 HN / OSS / Lobsters 真实数据
- [ ] 任意单源超时 → 该列降级，不拖垮全页
- [ ] 点击"保存" → `AI-Radar-Queue.md` 的 `## pending` 下新增一行 `- [ ] [标题](url) — 来源 (指标) | 时间`（若填备注则追加缩进 `> 备注内容`）
- [ ] 缓存命中时返回旧数据，过期后并行 fetch 最新数据
- [ ] 队列保存 + 删除 + 防重复均正常（本地 dev 环境）

### Tier 1（公网验收，Day 21）

- [ ] 公网 HTTPS 可访问，他人可打开浏览
- [ ] 缓存命中 FCP < 3s；冷启动 < 8s + loading 态
- [ ] 至少 2 源真实数据同时展示（第 3 源允许降级 UI，不算 Tier 1 失败）
- [ ] 页脚标注"数据来自各平台公开接口，非官方产品"
- [ ] 队列保存功能在公网环境下不可用（预期行为：Railway 无 vault 访问，`QUEUE_PATH` 为空时按钮置灰）

### 飞轮成功判据（非技术验收）

> 不是"每天打开几次"，而是"每周有几条变成 Claudian 能引用的 wiki 笔记"。

- [ ] Week 1：队列中有 ≥ 3 条，Claudian ingest 成功 ≥ 2 条
- [ ] Week 2：ingest 的知识点在后续问答中被 Claudian 引用 ≥ 1 次

## 风险与对策

| 风险 | 影响 | 对策 |
|------|------|------|
| **你是飞轮里唯一会疲劳的环节** | 每条 ingest 要手动操作 → 飞轮停转 | 队列批处理（一次"处理队列"代替逐条粘贴）；每天 90% 跳过、10% 进队列 |
| Algolia 偶发 8s 超时 | FCP 超标 | 15s timeout + stale-while-revalidate + 降级 UI |
| OSS Insight 限流 | 开源列不可用 | Probe 阶段未触发限流；若上线后出现，加大缓存间隔 |
| 队列膨胀 | 保存太多，ingest 不过来 | 你手动定期清理；Claudian ingest 时标记 skipped（`[x]` + `> skipped: 理由`）或移入 `## ingested` |
| Railway 免费档重启清空 ephemeral 文件系统 | 队列文件丢失 | 队列文件放在本地 Obsidian vault 内（`D:\Obsidian\Inbox\`），不在 Railway 容器里；Day 19-21 部署前队列已处理完毕 |

## 不做（MVP）

- ❌ 正文抓取 / LLM 摘要（Claudian ingest 时 WebFetch 读原文，不做预抓取）
- ❌ 数据库（队列用 Obsidian Markdown 文件，缓存用内存）
- ❌ 定时任务（被动缓存 + stale-while-revalidate）
- ❌ 个性化推荐
- ❌ 用户系统 / 登录
- ❌ 中文源
- ❌ 自动 ingest（必须是 Human-in-the-loop）

## Phase 2（21 天后）

- **Wiki 级去重**：Claudian ingest 前检查 URL 是否已存在于 `wiki/sources/` 中（避免同一条资讯建两次 concept）
- Claudian 根据 wiki 缺口提示"本周优先关注哪类源"（人工触发）
- `confidence: single-source` 标签（多源交叉验证前标记）
- 中文 RSS 试点（机器之心 / 量子位）
- ingested 条目归档（标记 `[x]` 的条目自动折叠到 `<details>` 块，保持队列文件可读）

## 附录 A：三源 Endpoint 参考

| 列 | Endpoint | 超时 | 备注 |
|----|----------|------|------|
| HN 热议 | `https://hn.algolia.com/api/v1/search?query=AI+OR+LLM+OR+GPT+OR+OpenAI+OR+Claude&tags=story&hitsPerPage=30` | 15s | 关键词预筛选，93% 命中率 |
| 开源趋势 | `https://api.ossinsight.io/q/trending-repos?period=past_24_hours&language=All` | 15s | 三源中最慢（~5.3s） |
| 社区讨论 | `https://lobste.rs/t/ai.json` | 15s | AI 标签预筛选；`comment_count` 字段名待实现时确认（probe 阶段已确认 JSON 结构含此字段） |

所有源均无需 API Key，GET 请求，返回 JSON。

---

> **Next**: [[姜学长/TECH-DESIGN-AI-Radar]] — Step 3
