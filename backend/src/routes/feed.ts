import { Router } from 'express';
import { feedCache } from '../services/cache.js';

export const feedRouter = Router();

feedRouter.get('/', async (_req, res) => {
  try {
    const cacheState = feedCache.get();

    if (cacheState.state === 'fresh') {
      res.json({ ...cacheState.data, cached: true });
      return;
    }

    if (cacheState.state === 'stale') {
      res.json({ ...cacheState.data, cached: true });
      feedCache.refreshInBackground();
      return;
    }

    const data = await feedCache.refreshNow();
    res.json({ ...data, cached: false });
  } catch (err) {
    console.error('[feed]', err);
    res.status(500).json({ error: 'Feed 获取失败' });
  }
});
