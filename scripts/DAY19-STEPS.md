# Day 19 部署准备（按顺序做）

> 对照 `DEPLOY-PRECHECK.md`。当前仓库**尚未** `git init`（2026-06-11 检查）。

## Step 0 — 构建（应已通过）

```powershell
cd "D:\Andy Project\Trending_topics\frontend"
npm run build

cd "D:\Andy Project\Trending_topics\backend"
npm run build
```

## Step 1 — GitHub 仓库

```powershell
cd "D:\Andy Project\Trending_topics"
git init
git add .
git status   # 确认没有 .env、node_modules
git commit -m "chore: AI Radar ready for deploy"
```

在 GitHub 新建空仓库，然后：

```powershell
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git branch -M main
git push -u origin main
```

**检查**：`git status` 里不应出现 `backend/.env`。

## Step 2 — Railway（先部署后端，拿到 URL）

1. [railway.app](https://railway.app) → New Project → Deploy from GitHub
2. 选刚 push 的仓库
3. **Settings → Root Directory** = `backend`
4. **Variables** 添加：

| 变量 | 值 |
|------|-----|
| `CORS_ORIGIN` | 先填 `http://localhost:5173`，Step 4 后再改成 Vercel 域名 |
| `QUEUE_PATH` | **不要填**（留空 = 队列禁用） |

5. Deploy 完成后，复制公网 URL，例如 `https://ai-radar-backend-production-xxxx.up.railway.app`

**冒烟（Railway 单独）**：

```powershell
curl https://<你的-railway域名>/api/health
# 期望: {"ok":true}
```

## Step 3 — 改 `vercel.json`

编辑 `frontend/vercel.json`，把占位符换成 **Step 2 的真实 Railway 域名**：

```json
"destination": "https://<你的-railway域名>/api/:path*"
```

提交并 push：

```powershell
git add frontend/vercel.json
git commit -m "chore: point vercel rewrites to Railway API"
git push
```

## Step 4 — Vercel（前端）

1. [vercel.com](https://vercel.com) → Add Project → 同一 GitHub 仓库
2. **Root Directory** = `frontend`
3. Framework Preset：Vite（默认即可）
4. Deploy

记下 Vercel 域名，例如 `https://ai-radar-xxx.vercel.app`。

## Step 5 — 回改 Railway CORS

回到 Railway **Variables**，把 `CORS_ORIGIN` 改成：

```
https://ai-radar-xxx.vercel.app
```

（与 Vercel 实际域名一致，含 `https://`，无尾部斜杠。）

Redeploy backend（或等自动重启）。

## Step 6 — 线上冒烟（DEPLOY-PRECHECK 第四节）

- [ ] `https://<railway>/api/health` → `{ ok: true }`
- [ ] 浏览器打开 `https://<vercel>/`，三列至少 2 源有数据
- [ ] 保存按钮 →「队列不可用」
- [ ] 页脚三行合规文案可见

## 常见问题

| 现象 | 先查 |
|------|------|
| 页面能开，三列空 | `vercel.json` destination 是否写对 Railway URL |
| Railway build 失败 | Root Directory 是否为 `backend` |
| 本地飞轮没了 | **不要**删本机 `backend/.env`；生产与本地分开 |

## Day 19 打卡一句话

「完成 GitHub push、Railway 后端、Vercel 前端、vercel.json rewrite 与 CORS 配对；线上 health 与 feed 冒烟通过。」
