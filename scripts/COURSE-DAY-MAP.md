# 21 天课表 ↔ AI Radar 打卡对照表

> 课程产品：**今日热搜**（微博 / 知乎 / B 站）  
> 你的项目：**AI Radar**（HN / OSS Insight / Lobsters + Obsidian 队列）  
> 原则：**能力路径一致，接口与数据源按 PRD 等价替换，不必硬做微博 API。**

---

## 三源等价映射（心得里写一句即可）

| 课程平台 | 角色 | AI Radar 列 | 后端文件 |
|---------|------|-------------|----------|
| 微博热搜 | 流量热榜 | **HN 热议** | `backend/src/services/hnAlgolia.ts` |
| 知乎热榜 | 社区讨论 | **社区讨论（Lobsters）** | `backend/src/services/lobsters.ts` |
| B 站热搜 | 第三榜单 | **开源趋势（OSS）** | `backend/src/services/ossInsight.ts` |

| 课程接口 | AI Radar 接口 |
|---------|---------------|
| `GET /api/hot/weibo` 等 | **`GET /api/feed`**（三源一次返回） |
| `GET /api/hot` | 同上 |
| `HotItem` rank/title/heat | **`FeedItem`** id/title/score/source |

---

## 总进度（自检）

| 阶段 | 天数 | AI Radar 状态 |
|------|------|---------------|
| 基础认知 | Day 1–3 | ✅ 文档与工具 |
| 需求与设计 | Day 4–6 | ✅ RESEARCH / PRD / TECH / AGENTS |
| 前端 Mock | Day 7–11 | ✅ 已过 Mock 阶段，现为 live API |
| 后端真实数据 | Day 12–15 | ✅ 三源全真 + 20min 缓存 |
| 联调测试 | Day 16–18 | ✅ Tier0 + QA + 页脚合规 + Rank Rail |
| 部署上线 | Day 19–21 | ⬜ 待做 |

---

## 逐日对照

### 第一阶段：基础认知（Day 1–3）

| Day | 课程要交什么 | AI Radar 怎么做 | 建议截图 / 附件 | 打卡一句话模板 |
|-----|-------------|-----------------|-----------------|----------------|
| **1** | Vibe 理解 + 对产品的期待 ≥200 字 | 已选 **AI 资讯聚合 + Obsidian 飞轮**，非微博站 | 可无代码图；可附 Obsidian 队列文件路径 | 「工具链 Cursor+GitHub+Vercel；产品为 AI Radar 三源看板+队列，不是今日热搜。」 |
| **2** | 第一个 Mock 热榜页 + 可选部署链接 | 等价：**Day2 用 Bolt 可跳过**；你方已在 Cursor 完成正式 UI | 首页三列截图 或 早期 Mock 截图 | 「已在 IDE 完成三列卡片，课程 Bolt 步骤等价为本项目 frontend。」 |
| **3** | 分享 `RESEARCH.md` | `RESEARCH-AI-Radar.md` + `scripts/PROBE-RESULTS.md` | 文档目录截图或粘贴「为何选三源」段落 | 「先调研再写码；probe 验证 HN/OSS/Lobsters 可替代微博方案。」 |

**仓库路径：** `RESEARCH-AI-Radar.md`、`PRD-AI-Radar.md`、`TECH-DESIGN-AI-Radar.md`、`AGENTS.md`

---

### 第二阶段：需求与设计（Day 4–6）

| Day | 课程要交什么 | AI Radar 怎么做 | 建议截图 / 附件 | 打卡一句话模板 |
|-----|-------------|-----------------|-----------------|----------------|
| **4** | 完整 PRD + AI 优化建议 ≥3 条 | `PRD-AI-Radar.md`（含飞轮、队列、Tier0/1） | PRD 目录或「不做清单」截图 | 「PRD 边界：Radar 只发现+送审，ingest 在 Claudian。」 |
| **5** | TECH_DESIGN + 架构图 + 为何需要后端 | `TECH-DESIGN-AI-Radar.md` | 文内数据流图或自画：浏览器→Express→三源 | 「后端代理防 CORS、统一 FeedItem、内存缓存。」 |
| **6** | `AGENTS.md` + 三文档放根目录 | `AGENTS.md`（含 Day 7–21 排期、Design Direction） | `AGENTS.md` 文件树截图 | 「AGENTS 约束 AI：无 UI 库、无 DB、队列写 Obsidian。」 |

---

### 第三阶段：前端开发（Day 7–11）

| Day | 课程要交什么 | AI Radar 怎么做 | 建议截图 / 附件 | 打卡一句话模板 |
|-----|-------------|-----------------|-----------------|----------------|
| **7** | 项目结构 + `npm run dev` | `frontend/` + `backend/` 已初始化 | 两文件夹结构截图 | 「frontend=Vite React，backend=Express 3001。」 |
| **8** | 首页三卡 Mock 网格 | `FeedGrid` + `CardColumn` + `NewsCard` | 三列 Mock/真实数据截图 | 「三列 Grid，每列 15 条上限+展开更多。」 |
| **9** | Loading + Error 截图 + 心得 | `SkeletonCard`、`DegradedColumn`；mock 用 `MOCK_FAULTS` | error 列 + 骨架屏各一张 | 「多源必须按列降级，不能整页白屏。」 |
| **10** | Network `/api/hot/weibo` 200 + CORS 记录 | **`/api/feed` 200**；Vite proxy → 3001 | Network 里 `feed` + Preview | 「等价 weibo 接口；走 5173 代理无 CORS。」 |
| **11** | 三平台 100% 后端 + `/api/hot` JSON | 三列均来自 **`GET /api/feed`** | Preview 整段 JSON（可打码） | 「一次聚合 hn/oss/lobsters，非三个 hot 路由。」 |

**仓库路径：** `frontend/src/components/`、`frontend/vite.config.ts`、`backend/src/routes/feed.ts`

---

### 第四阶段：后端与数据（Day 12–15）

| Day | 课程要交什么 | AI Radar 怎么做 | 建议截图 / 附件 | 打卡一句话模板 |
|-----|-------------|-----------------|-----------------|----------------|
| **12** | TTL 说明 + 终端 cache hit | TTL **1200 秒（20min）**；`cached: true/false`（无 hit 日志） | 终端两次 `curl` 见 `cached` 或 Network | 「20min 对齐 OSS 慢源与限流；第二次 cached=true。」 |
| **13** | 微博真实 ≥10 条截图 | **HN 列** 真实 Algolia 数据 | HN 列特写或 Network `hn` 数组 | 「第一源 live：HN 热议约 15 条。」 |
| **14** | 知乎真实 + 两卡并排 + 解析对比一句 | **Lobsters 真实** + 与 HN 并排 | HN + Lobsters 两列截图 | 「HN 解析 hits 嵌套；Lobsters 顶层数组+tags。」 |
| **15** | 三平台全真 + README + 全页 + 1 条 item JSON | 三源全真；数据说明见 PRD 附录 A、`backend/README.md` | **全页三列** + 粘贴一条 `FeedItem` | 「三源非 Mock；统一 FeedItem 契约。」 |

**验证命令：**

```powershell
node scripts/tier0-acceptance.mjs
```

**单条 JSON 示例路径：** Network → `feed` → `hn[0]` 或 `oss[0]`

---

### 第五阶段：联调测试（Day 16–18）

| Day | 课程要交什么 | AI Radar 怎么做 | 建议截图 / 附件 | 打卡一句话模板 |
|-----|-------------|-----------------|-----------------|----------------|
| **16** | 测试清单 + 修 2 Bug + 1 个原因/fix | `scripts/QA-TEST-CHECKLIST.md`；已修 STALE/Queue 顶栏等 | 勾选后的 QA 清单截图 | 「B1：STALE 30min 与缓存 20min 不一致→改为 20min。」 |
| **17** | 失败态+恢复对比 + 页脚合规 | `TIER0_SIMULATE_OSS_ERROR=1` 测 OSS 列；Footer 已有声明 | OSS 降级 vs 正常对比 | 「单源挂不影响另两列；页脚注明非官方。」 |
| **18** | ≥3 项体验优化 + build 成功 + 收获 ≥100 字 | 冷启动文案、Queue(N)、缓存/刷新提示；`npm run build` | 终端 build 成功截图 | 「主路径完成：文档→live API→队列→QA。」 |

**Day 17 模拟命令：**

```powershell
cd backend
$env:TIER0_SIMULATE_OSS_ERROR="1"
npm run dev
# 测完去掉变量再启动
```

**Day 18 build：**

```powershell
cd frontend && npm run build
cd backend && npm run build
```

---

### 第六阶段：部署上线（Day 19–21）⬜ 待你做

| Day | 课程要交什么 | AI Radar 怎么做 | 建议截图 / 附件 | 打卡一句话模板 |
|-----|-------------|-----------------|-----------------|----------------|
| **19** | build 成功 + 部署检查表 ≥5 项 | `frontend` build；列 `PORT`/`CORS_ORIGIN`/`QUEUE_PATH`/`vercel.json` | dist 或 build 日志 | 「前端 Vercel；后端 Railway；QUEUE_PATH 生产留空。」 |
| **20** | **HTTPS 线上链接** + 部署心得 ≥200 字 | Push GitHub → Vercel(`frontend/`) → Railway(`backend/`) → 改 `vercel.json` rewrites | 线上全页截图 + URL | 「公网可浏览；保存按钮置灰符合 PRD。」 |
| **21** | 总结 ≥500 字 + 链接 + 朋友反馈 | 强调飞轮：Radar→Queue→Claudian；自评 1–5 分 | 星球长文 + 链接 | 「21 天从文档到上线；下步可加 Phase2 中文源。」 |

**部署检查表（Day 19 用）：**

- [ ] `frontend/npm run build` 成功
- [ ] `backend` 本地 `npm run dev` 正常
- [ ] GitHub 已推送
- [ ] Railway：`CORS_ORIGIN` = Vercel 域名
- [ ] Railway：`QUEUE_PATH` 为空（队列禁用）
- [ ] `frontend/vercel.json` 指向 Railway API
- [ ] 线上 `/api/feed` 至少 2 源有数据

**相关文件：** `frontend/vercel.json`、`backend/.env.example`、`AGENTS.md` Day 19–21 节

---

## 本地每日启动（打卡联调用）

```powershell
# 终端 A
cd "D:\Andy Project\Trending_topics\backend"
npm run dev

# 终端 B
cd "D:\Andy Project\Trending_topics\frontend"
npm run dev
```

浏览器：`http://localhost:5173/`  
关干净端口：`netstat -ano | findstr :3001` → `taskkill /PID <pid> /F /T`

---

## 知识星球打卡通用模板（200～300 字）

```text
【Day X · AI Radar 打卡】

今日对应课程 Day X（今日热搜），本项目等价为：________。

完成内容：
1. 
2. 

截图：________。

卡点/解决：________（若无则写「一次成功」）。

思考：多源聚合 / 缓存 / 飞轮 / 部署 中选 1～2 点。
```

---

## 你独有的加分项（课程没有，可写进 Day 21）

- Obsidian 队列：`D:\Obsidian\Inbox\AI-Radar-Queue.md`
- 保存 → Claudian「处理 Inbox 队列」飞轮
- probes 验证报告：`scripts/PROBE-RESULTS.md`
- 自动化验收：`scripts/tier0-acceptance.mjs`

---

*最后更新：与当前仓库状态同步（Day 1–16 已覆盖，Day 19–21 待部署）。*
