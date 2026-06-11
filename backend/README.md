# AI Radar — Backend

Express API for feed aggregation and Obsidian queue I/O.

## Setup

```bash
cd backend
cp .env.example .env   # Windows: copy .env.example .env
npm install
npm run dev            # http://localhost:3001
```

## Endpoints (current)

| Method | Path | Status |
|--------|------|--------|
| GET | `/api/health` | ✅ `{ ok: true }` |
| GET | `/api/feed` | 三源聚合 + 20min 缓存 |
| GET | `/api/queue` | ✅ returns `{ entries, total, enabled }` |
| POST | `/api/queue` | 追加 pending（409 防重复 URL） |
| DELETE | `/api/queue/:id` | 按 id 删除 pending 行 |

## Environment

See `.env.example`. `QUEUE_PATH` empty → queue writes disabled (Railway production).
