# AI Radar 全面测试清单（Day 16–18 / 打卡用）

> 最近更新：Day 17–18 收尾 · 环境：Windows · backend 3001 + frontend 5173

## 自动化

- [x] `node scripts/tier0-acceptance.mjs` — health / 三源 / 缓存 / 队列
- [x] `npm run build`（frontend + backend tsc）

## 功能（浏览器目视）

- [x] 首页三列真实数据（HN / OSS / Lobsters）
- [x] 单源降级（`TIER0_SIMULATE_OSS_ERROR=1` 脚本已验）
- [x] 保存 → `AI-Radar-Queue.md` 新增 pending 行
- [x] 重复保存 →「已在队列中」
- [x] `/queue` 列表与删除
- [x] 顶栏「· 缓存」「· 更新中…」
- [x] 后端未启动时错误提示 + 刷新
- [x] `<1024px` 单列布局

## Bug 列表

| # | 严重度 | 现象 | 状态 |
|---|--------|------|------|
| B1 | 低 | 顶栏「可能过期」30min 触发，但后端缓存 20min 已 stale | **已修复** |
| B2 | 低 | `/queue` 页顶栏无 `Queue (N)`，与 Feed 不一致 | **已修复** |
| B3 | 低 | 保存失败按钮文案不明确，不知可重试 | **已优化** |
| — | — | 3001 端口占用 EADDRINUSE | 环境操作，非代码 Bug |
| — | — | React StrictMode 双请求 feed | 开发预期行为 |

## Day 17–18 补充

- [x] 页脚合规三行（学习项目 / 数据源 / 20min + 联系占位）
- [x] OSS 降级脚本 `tier0-acceptance.mjs --degrade-only`
- [x] Rank Rail 首页、focus-visible、非紫色 favicon
- [x] `scripts/DEPLOY-PRECHECK.md` 部署前检查表

## 未发现阻塞级 Bug

核心链路（feed / 缓存 / 队列 / 降级）均通过。主路径可进入 Day 19 部署。
