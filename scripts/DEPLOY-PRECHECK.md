# 部署前检查表（Day 18 整理 → Day 19–21 执行）

## 构建

- [ ] `cd frontend && npm run build` 成功
- [ ] `cd backend && npm run build` 成功（`tsc`）
- [ ] 本地 `backend npm run dev` + `frontend npm run dev` 联调正常

## GitHub

- [ ] 代码已 push 到远程仓库
- [ ] `.env` / 真实 API Key 未提交（仅 `.env.example`）

## Railway（backend）

- [ ] 项目根目录或 `backend/` 已连接
- [ ] `PORT` 由平台注入
- [ ] `CORS_ORIGIN` = 你的 Vercel 前端域名（含 `https://`）
- [ ] `QUEUE_PATH` **留空**（生产队列禁用，保存按钮置灰）
- [ ] `DEEPSEEK` 等无关变量不要误加（本项目用不到）

## Vercel（frontend）

- [ ] Root Directory = `frontend`
- [ ] `frontend/vercel.json` 中 `rewrites` 指向 Railway API 地址
- [ ] 部署后浏览器访问 HTTPS 首页

## 线上冒烟

- [ ] `GET https://<railway>/api/health` → `{ ok: true }`
- [ ] `GET https://<vercel>/api/feed`（经 rewrite）至少 2 源有数据
- [ ] 保存按钮显示「队列不可用」（`QUEUE_PATH` 为空时预期行为）
- [ ] 页脚合规文案可见

## 回滚

- [ ] 保留本地可跑的 `backend/.env`（含 Obsidian `QUEUE_PATH`）仅用于开发
