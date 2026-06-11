# Day 16–18 打磨清单

## Day 16 已落实

| 项 | 说明 |
|----|------|
| 缓存提示 | Header「缓存」「可能过期」（STALE 已与 20min 对齐） |
| 静默刷新 | 后台刷新时「刷新中」，不整页骨架屏 |
| 全页失败 | 无数据且非 loading 时提示检查后端 +「刷新」 |
| 响应式 | `<1024px` 三列改单列 |
| 顶栏 | Queue 显示 `Queue (N)`；`/queue` 页一致 |
| 保存后 | 派发事件，Queue 计数自动更新 |
| QA | `QA-TEST-CHECKLIST.md`；B1–B3 已修 |

## Day 17 已落实

| 项 | 说明 |
|----|------|
| 单源降级 | `TIER0_SIMULATE_OSS_ERROR=1` + `tier0 --degrade-only` |
| 页脚合规 | 个人学习 / 非官方 / 20min TTL / 联系占位 |
| 列内刷新 | `DegradedColumn` 文字链「刷新」 |

## Day 18 已落实

| 项 | 说明 |
|----|------|
| Rank Rail 视觉 | 排名轨、列色条、JetBrains Mono |
| 冷启动 | 顶栏「获取中…」（取代居中横幅） |
| a11y | focus-visible、prefers-reduced-motion |
| favicon | 雷达风 SVG（替换紫色 Vite 默认） |
| title | `AI Radar — AI 动态看板` |
| score 为 0 | 不显示空热度 |
| 部署检查表 | `DEPLOY-PRECHECK.md` |
| 打卡文档 | `DAY17-18.md` |

## 建议你本地过目（5 分钟）

1. **OSS 降级**：按 `DAY17-18.md` 模拟，截失败 vs 恢复对比
2. **缓存**：20 分钟内刷新，顶栏出现「缓存」
3. **窄屏**：宽度 &lt; 1024px，三列竖排
4. **保存**：点保存后 `Queue (N)` +1
5. **build**：`frontend` + `backend` 均 `npm run build`

## 下一步

**Day 19–21 部署**：见 `DEPLOY-PRECHECK.md` 与 `AGENTS.md` Day 19–21。
