import cors from 'cors';
import express from 'express';
import { rateLimit } from './middleware/rateLimit.js';
import { feedRouter } from './routes/feed.js';
import { queueRouter } from './routes/queue.js';

const app = express();
const port = Number(process.env.PORT) || 3001;
const corsOrigin = process.env.CORS_ORIGIN ?? 'http://localhost:5173';

app.use(
  cors({
    origin: corsOrigin,
  }),
);
app.use(express.json());
app.use(rateLimit);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.use('/api/feed', feedRouter);
app.use('/api/queue', queueRouter);

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.listen(port, () => {
  console.log(`AI Radar API listening on http://localhost:${port}`);
  console.log(`CORS origin: ${corsOrigin}`);
  console.log(`Queue: ${process.env.QUEUE_PATH?.trim() ? 'enabled' : 'disabled'}`);
});
