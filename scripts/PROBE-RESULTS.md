# AI Radar — Probe 结果（2026-05-27）

运行环境：本地 Node.js（Cursor 沙箱外）  
脚本：`scripts/probe-sources.mjs` + 补充 endpoint 探测

---

## 总结表

| 数据源 | Endpoint | 状态 | 延迟 | MVP 建议 |
|--------|----------|------|------|----------|
| **HN Algolia Search** | `hn.algolia.com/api/v1/search?query=AI+OR+LLM+...` | ✅ PASS | ~1.6s | **P0 采用** |
| HN topstories + 关键词 | Firebase `/v0/topstories` + 50 次 item 请求 | ⚠️ DEGRADED | ~25s | 冷缓存太慢，不采用 |
| **Reddit r/ML** | `reddit.com/r/MachineLearning.json` | ❌ FAIL | timeout | 当前网络不可达（见下） |
| GitHub Trending 第三方 | herokuapp / now.sh | ❌ FAIL | timeout / dead | **放弃** |
| **GitHub Search API** | `api.github.com/search/repositories?q=topic:machine-learning...` | ✅ PASS | ~1.1s | P1 备选 |
| **OSS Insight Trending** | `api.ossinsight.io/q/trending-repos?period=past_24_hours` | ✅ PASS | ~5.3s | **P0 采用（替代 GitHub Trending）** |
| **Lobsters /t/ai** | `lobste.rs/t/ai.json` | ✅ PASS | ~0.4s | **P0 替代 Reddit** |
| **Dev.to tag=ai** | `dev.to/api/articles?tag=ai` | ✅ PASS | ~1.6s | P1 备选 |

---

## 分项详情

### 1. Hacker News — Algolia（推荐）

- **URL**: `https://hn.algolia.com/api/v1/search?query=AI+OR+LLM+OR+GPT+OR+OpenAI+OR+Claude&tags=story&hitsPerPage=30`
- **结果**: 30 条，关键词匹配 28 条（93.3%）
- **无需 API Key**
- **结论**: 比 `/topstories` + 字符串过滤更贴题、更快；RESEARCH 应写 Algolia，不要写 topstories

### 2. Hacker News — topstories（不推荐）

- 50 条全站热榜中仅 10 条命中 AI 关键词（20%）
- 需 50 次串行 item 请求，总耗时 **~25 秒**
- **与 FCP < 3s 成功标准直接冲突**

### 3. Reddit r/MachineLearning（当前环境失败）

- `www.reddit.com` / `old.reddit.com` 均 `fetch failed` / 15s timeout
- **可能原因**: 本地网络（中国大陆）对 Reddit 封锁；Railway 海外节点**可能**可用，但需在 Railway 上二次 probe
- **MVP 建议**: 不要押 Reddit；用 **Lobsters `/t/ai.json`** 作社区讨论源

### 4. GitHub Trending 第三方 API（失败）

- `gh-trending-api.herokuapp.com` — 8s timeout（服务疑似已死）
- `github-trending-api.now.sh` — fetch failed
- RESEARCH 里「非官方但稳定」**不成立**

### 5. GitHub — 官方 Search API（可用）

- **URL 示例**: `https://api.github.com/search/repositories?q=topic:machine-learning+stars:>500&sort=updated&order=desc&per_page=15`
- 200 OK，~1s，返回结构化 repo 列表
- 未认证 rate limit 60 req/h — **生产环境建议 `GITHUB_TOKEN`**
- 语义是「高星 ML 仓库」而非 trending page，但可接受

### 6. OSS Insight Trending（推荐替代 GitHub Trending）

- **URL**: `https://api.ossinsight.io/q/trending-repos?period=past_24_hours&language=All`
- 200 OK，返回 24h trending repos，含 `repo_name`, `description`, `stars`, `total_score`
- 内容 AI 相关度高（实测含 Claude Code、AI engineering 等项目）
- **结论**: 比死掉的第三方 Trending API 更适合 MVP

### 7. Lobsters AI 标签（Reddit 替代）

- **URL**: `https://lobste.rs/t/ai.json`
- 200 OK，~400ms，25 条，技术向、AI 标签已筛选
- 无需 Auth，JSON 结构清晰

### 8. Dev.to（备选）

- **URL**: `https://dev.to/api/articles?tag=ai&per_page=15`
- 200 OK，官方 API，偏教程/博客，可作第三源或 Reddit 替补

---

## 推荐 MVP 三源组合（基于 probe）

| 卡片列 | 数据源 | Endpoint |
|--------|--------|----------|
| HN 热议 | HN Algolia | 见上 |
| 开源趋势 | OSS Insight | `api.ossinsight.io/q/trending-repos?period=past_24_hours&language=All` |
| 社区讨论 | Lobsters AI | `lobste.rs/t/ai.json` |

**Tier 0 降级**: Reddit 在 Railway 探测通过后再替换 Lobsters；GitHub 列仅用 OSS Insight。

---

## 对 RESEARCH-AI-Radar.md 的修改建议

1. 第 4 节表格：HN 改为 **Algolia**；GitHub 改为 **OSS Insight**（或 Search API）；Reddit 改为 **Lobsters**（或标注「Reddit 待 Railway 验证」）
2. 删除「GitHub 非官方稳定 API」表述
3. 成功标准「三平台」改为具体三源名称，并允许 Reddit 替换为 Lobsters
4. 阻塞项 #1 标记 HN + OSS Insight + Lobsters 为 ✅ 已验证；Reddit 为 ⬜ Railway 待测
5. FCP：三源并行 fetch 预估 ~2–7s（OSS Insight 最慢）；仍建议 stale-while-revalidate，避免冷启动打满 3 源

---

## 复现

```bash
node scripts/probe-sources.mjs
```
