# Tier 0 本地验收清单

> 对应 PRD「成功标准 — Tier 0（Day 18）」。自动化脚本 + 少量浏览器目视。

## 前置

1. `backend/.env` 含 `QUEUE_PATH=D:\Obsidian\Inbox\AI-Radar-Queue.md`
2. 后端：`cd backend && npm run dev`（看到 `Queue: enabled`）
3. 前端（目视项）：`cd frontend && npm run dev` → `http://localhost:5173/`

## 一键自动验收

```powershell
# 建议刚启动 backend 后立刻跑（便于测 cached=false → true）
node scripts/tier0-acceptance.mjs
```

### 单源降级（自动）

```powershell
# 后端终端 Ctrl+C 后：
cd backend
$env:TIER0_SIMULATE_OSS_ERROR="1"
npm run dev

# 另一终端：
node scripts/tier0-acceptance.mjs --degrade-only

# 测完：Ctrl+C，去掉环境变量
Remove-Item Env:TIER0_SIMULATE_OSS_ERROR -ErrorAction SilentlyContinue
npm run dev
```

浏览器目视：首页「开源趋势」列显示「请求超时」+ 刷新，HN / Lobsters 仍有卡片。

---

## 六项对照

| # | PRD 要求 | 验收方式 | 结果 |
|---|----------|----------|------|
| 1 | 三列真实数据 | 脚本 `[1]` 或页面三列有真实标题 | ✅ hn/oss/lob 各 15 条 |
| 2 | 单源降级 | 脚本 `--degrade-only` + 页面 OSS 列错误态 | ✅ |
| 3 | 保存写队列文件 | 脚本 `[3]` POST；目视 `AI-Radar-Queue.md` | ✅ |
| 4 | 缓存 | 脚本 `[2]`；重启 backend 后第 1 次 `cached=false` | ✅ 命中路径 |
| 5 | 删除 + 防重复 | 脚本 `[3]` 409 + DELETE | ✅ |

---

## 你本地可再确认（2 分钟）

- [ ] 浏览器点一条「保存」→ 打开 `D:\Obsidian\Inbox\AI-Radar-Queue.md` 见新行
- [ ] `/queue` 页能看到 pending 列表
- [ ] 窗口拉宽，三列同时可见

---

## 验收记录

- 日期：2026-06-04
- 环境：Windows，Node 24，API `localhost:3001`
- 自动脚本：通过（含降级模拟）

**Tier 0：通过** → 可进入 Day 16–18 打磨与 Day 19–21 部署。
