---
status: probes-verified
project: AI Radar — AI 资讯聚合看板
step: 1/5 Research
created: 2026-05-27
updated: 2026-05-27
probe-script: d:\Andy Project\Trending_topics\scripts\probe-sources.mjs
probe-report: d:\Andy Project\Trending_topics\scripts\PROBE-RESULTS.md
contributors:
  - 我（项目 Owner）
  - Claudian（AI 知识库助手）
  - Gemini（外部评审）
  - Cursor（外部评审 + Probe 执行）
---

# RESEARCH：AI Radar

> 四方讨论 + Probe 验证。三源已全部在本地 Node.js 跑通。

## 1. 我要做什么？（What）

**一句话**：一个极简 AI 行业动态看板，一屏聚合 HN Algolia（AI 热议）、OSS Insight（开源趋势）、Lobsters /t/ai（社区讨论）的 AI 资讯，卡片网格展示，点击直达原文。

**用户故事**：
- 打开网页 → 一屏看到 AI 领域正在热议的话题、开源项目和社区讨论
- 点击任意条目 → 新标签页打开原文链接
- 数据近实时（最长 30 分钟延迟）自动刷新

**边界（明确不做）**：
- 不做用户系统 / 登录
- 不做个性化推荐
- 不做历史热榜回溯（MVP）
- 不做移动端 App
- **不做数据库**（纯内存缓存，不引入 PostgreSQL/MongoDB）
- **不做后台定时任务**（被动触发缓存 + stale-while-revalidate）
- **不做正文抓取 / LLM 摘要**（只拿标题和链接，点击跳原文）
- **不做中文源**（MVP 阶段不验证）
- **不做三平台等量强对齐**（各源返回数不同，按实际条数展示）

## 2. 为什么要做？（Why）

| 角度 | 回答 |
|------|------|
| 真实需求 | 每天需要追踪 AI 行业动态（新模型、开源项目、产品发布），不想在多个 App/网站之间切换 |
| 个人价值 | Vibe Coding 全链路实战，从 0 到 1 交付一个自己每天会打开看的产品 |
| 学习目标 | 掌握 Research→PRD→Tech Design→AGENTS.md→Build 五步流 |

> **为什么要改姜学长的数据源？** 微博/知乎/B站的热榜是娱乐八卦，不是 AI 资讯。做完不会用 = 电子垃圾。

## 3. 竞品参考

| 产品 | 形态 | 差异 |
|------|------|------|
| Hacker News 首页 | 单平台 | 无跨平台聚合，无 AI 筛选 |
| Lobsters | 单社区 | 无跨平台 |
| Techmeme | 专业聚合 | 商业产品，我们做的是个人学习级 MVP |
| 各 AI Newsletter | 邮件推送 | 非实时看板；**我们只做 3 源极简版** |

## 4. 数据源 —— 选什么、怎么拿

### 4.1 接入规格（Probe 已验证 ✅）

| # | 卡片列 | 数据源 | Endpoint | 延迟 | AI 相关度 | Auth |
|---|--------|--------|----------|------|----------|------|
| 1 | **HN 热议** | HN Algolia Search | `https://hn.algolia.com/api/v1/search?query=AI+OR+LLM+OR+GPT+OR+OpenAI+OR+Claude&tags=story&hitsPerPage=30` | ~1.6s | 93%（30 条中 28 条） | 无需 |
| 2 | **开源趋势** | OSS Insight | `https://api.ossinsight.io/q/trending-repos?period=past_24_hours&language=All` | ~5.3s | 高（含 Claude Code、AI engineering 等） | 无需 |
| 3 | **社区讨论** | Lobsters /t/ai | `https://lobste.rs/t/ai.json` | ~0.4s | AI 标签已预筛选 | 无需 |

**为什么这三个？**
- ✅ 全部在本地 Node.js 跑通（2026-05-27 probe）
- ✅ 全部有官方 JSON API，无需页面解析，无需逆向签名
- ✅ 全部无需 API Key
- ✅ Railway 海外节点访问无障碍
- ✅ 三源并行 fetch，冷启动预估 2-7s（OSS Insight 最慢）

### 4.2 被 Probe 证伪的源（不采用）

| 源 | 原方案 | Probe 结果 | 不采用原因 |
|----|--------|-----------|-----------|
| HN /topstories | RESEARCH v4.1 默认 | ⚠️ 50 次串行请求 ~25s，AI 命中仅 20% | 与 FCP < 3s 直接冲突；换成 Algolia |
| Reddit r/ML | RESEARCH v4.1 P0 | ❌ 本地 timeout（国内网络封锁） | 当前环境完全不可达；换成 Lobsters /t/ai |
| GitHub Trending 第三方 | RESEARCH v4.1 P1 | ❌ herokuapp 超时 + now.sh 已死 | 两个服务都不可用；换成 OSS Insight |

### 4.3 Scope 裁剪规则

| 场景 | 处理 |
|------|------|
| 正常 | HN Algolia + OSS Insight + Lobsters，三列并行展示 |
| OSS Insight 超时 | 该列显示"数据加载失败"，其余正常展示 |
| 仅 1 源可用 | 单列全宽展示，其余源占位 |
| 全部 FAIL | 展示前端框架 + Mock 数据 |

## 5. 关键词过滤 —— 比 v4.1 大幅简化

**Probe 后的策略变化**：三个源本身已高度偏向 AI，不需要 v4.1 那种重过滤。

| 源 | 过滤策略 | 理由 |
|----|---------|------|
| HN Algolia | **无需后端过滤** — query 参数已带 AI 关键词 | 93% 命中率，后端过滤是多余操作 |
| OSS Insight | **轻量过滤**（可选） — 标题包含 AI/LLM/Agent/Model/Open | 大部分 trending repo 已偏 AI，过滤作为兜底 |
| Lobsters /t/ai | **无需过滤** — AI 标签已预筛选 | 0 过滤成本 |

**关键词文件**（仅用于 OSS Insight 兜底）：`keywords.json` 维护，MVP 宁滥勿漏，词表只增不减。

## 6. 技术约束

| 维度 | 约束 |
|------|------|
| 技术栈 | React + TypeScript（前端）+ Express（后端） |
| 部署 | Vercel（前端）+ Railway（后端），免费档 |
| **缓存** | 后端内存被动缓存（In-Memory Cache），过期 20-30 分钟。**用户请求来了 → 检查是否过期 → 过期并行请求 3 个上游。过期时仍先返回旧缓存（stale-while-revalidate），避免冷启动白屏** |
| **超时** | 单源 15s timeout（HN Algolia 偶发 8s，留余量）。超时降级，不阻塞其他源 |
| **CORS** | Express `cors` 中间件允许 Vercel 域名。前端不直连第三方 |
| **Rate Limit** | 全局简单限制（单 IP 每分钟最多 30 次），保护 Railway 额度 |
| 并发 | 单用户场景 |
| 数据规范 | 后端统一返回 `{ id, title, source, url, score }` |
| **并行请求** | 三源 `Promise.allSettled` 并行 fetch，不串行 |

## 7. 成功标准（分 Tier 验收）

### Tier 0（本地验收，Day 18 前）

- [ ] HN Algolia、OSS Insight、Lobsters 三源至少 2 个展示真实数据（非 Mock）
- [ ] 任意单源超时/失败 → 该列降级显示"数据加载失败"，不拖垮全页
- [ ] 后端内存缓存生效（20-30 分钟过期，过期后并行 fetch + 返回旧缓存）
- [ ] 数据统一规范化为 `{ id, title, source, url, score }`

### Tier 1（公网验收，Day 21 前）

- [ ] 公网 HTTPS 可访问，他人可用浏览器打开
- [ ] **缓存命中时** FCP < 3 秒；**冷启动** < 8 秒 + loading 态（三源并行 + stale-while-revalidate）
- [ ] 至少 2 源真实数据同时展示（OSS Insight 超时则 2 源 + 1 降级也算通过）
- [ ] 点击卡片 → 新标签页打开原文
- [ ] 页脚标注"数据来自各平台公开接口，非官方产品"

## 8. 阻塞项（Probe 已完成）

| # | 阻塞项 | 状态 | 结果 |
|---|--------|------|------|
| 1 | HN Algolia 连通性 | ✅ 已通过 | 1.6s，30 条，93% AI 相关 |
| 2 | OSS Insight 连通性 | ✅ 已通过 | 5.3s，24h trending，AI 密度高 |
| 3 | Lobsters /t/ai 连通性 | ✅ 已通过 | 0.4s，25 条，AI 标签预筛选 |
| 4 | 三源并行 + 缓存策略可行 | ⬜ 待实现 | Day 12-15 实现后验收 |
| 5 | Vercel + Railway CORS | ⬜ 待验证 | Day 2 空壳部署 |
| 6 | Cursor 环境正常 | ✅ 已过 | Day 1 |

**不再阻塞的项**：
- ~~Reddit r/ML~~ → 已换成 Lobsters，probe 通过
- ~~GitHub Trending 第三方~~ → 已换成 OSS Insight，probe 通过
- ~~HN topstories~~ → 已换成 Algolia，probe 通过
- ~~关键词过滤器召回率~~ → HN Algolia 查询自带关键词，Lobsters 标签预筛选，OSS Insight 轻量化兜底

---

## 版本记录

| 日期 | 版本 | 变更 |
|------|------|------|
| 2026-05-27 | v1 | 姜学长原框架初稿（微博/知乎/B站） |
| 2026-05-27 | v2 | Claudian 增强：数据可行性 + 技术约束 + 成功标准 |
| 2026-05-27 | v3 | Gemini 评审：指出反爬死穴 + 成功标准量化 + 三个"不做" |
| 2026-05-27 | v4 | 三方融合：数据源改为 HN/Reddit/GitHub + 关键词过滤 + 中文源占位 |
| 2026-05-27 | v4.1 | Cursor 评审：final→draft-pending-probes；FCP 分 Tier；GitHub P0→P1；补 endpoint/降级路径/关键词 |
| 2026-05-27 | **v4.2** | **Probe 验证**：三源锁定 HN Algolia + OSS Insight + Lobsters；删除 Reddit/GitHub Trending 第三方/topstories；关键词过滤简化为仅 OSS Insight 兜底；并行 fetch + stale-while-revalidate；status 更新为 probes-verified |
