import { Router } from 'express';
import {
  appendQueueEntry,
  deleteQueueEntryById,
  isQueueEnabled,
  listPendingEntries,
  urlExistsInQueue,
} from '../services/queueFile.js';
import type { QueueResponse, SaveRequest } from '../types.js';

export const queueRouter = Router();

function disabledResponse(): QueueResponse {
  return { entries: [], total: 0, enabled: false };
}

queueRouter.get('/', async (_req, res) => {
  if (!isQueueEnabled()) {
    res.json(disabledResponse());
    return;
  }
  try {
    const entries = await listPendingEntries();
    res.json({ entries, total: entries.length, enabled: true });
  } catch (err) {
    console.error('[queue GET]', err);
    res.status(500).json({ error: '读取队列失败' });
  }
});

queueRouter.post('/', async (req, res) => {
  if (!isQueueEnabled()) {
    res.status(405).json({ success: false, error: '队列不可用' });
    return;
  }

  const body = req.body as SaveRequest;
  if (!body?.title || !body?.url || !body?.source || !body?.metric) {
    res.status(400).json({ success: false, error: '缺少必填字段' });
    return;
  }

  try {
    if (await urlExistsInQueue(body.url)) {
      res.status(409).json({ success: false, error: '已在队列中' });
      return;
    }
    await appendQueueEntry(body);
    res.json({ success: true });
  } catch (err) {
    console.error('[queue POST]', err);
    res.status(500).json({ success: false, error: '写入队列失败' });
  }
});

queueRouter.delete('/:id', async (req, res) => {
  if (!isQueueEnabled()) {
    res.status(405).json({ success: false, error: '队列不可用' });
    return;
  }

  try {
    const removed = await deleteQueueEntryById(req.params.id);
    if (!removed) {
      res.status(404).json({ success: false, error: '条目不存在' });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    console.error('[queue DELETE]', err);
    res.status(500).json({ success: false, error: '删除失败' });
  }
});
