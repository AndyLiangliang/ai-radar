import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import queueStyles from '../styles/queue.module.css';
import type { QueueEntry, QueueResponse } from '../types';

export function QueueItem({
  entry,
  onDelete,
  deleting,
}: {
  entry: QueueEntry;
  onDelete: (id: string) => void;
  deleting: boolean;
}) {
  return (
    <article className={queueStyles.item}>
      <a
        className={queueStyles.itemTitle}
        href={entry.url}
        target="_blank"
        rel="noopener noreferrer"
      >
        {entry.title}
      </a>
      <span className={queueStyles.itemMeta}>
        {entry.source} · {entry.metric} · {entry.capturedAt}
      </span>
      {entry.note ? <p className={queueStyles.itemNote}>{entry.note}</p> : null}
      <button
        type="button"
        className={queueStyles.deleteBtn}
        onClick={() => onDelete(entry.id)}
        disabled={deleting}
      >
        删除
      </button>
    </article>
  );
}

export function QueueView() {
  const [entries, setEntries] = useState<QueueEntry[]>([]);
  const [enabled, setEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<QueueResponse>('/api/queue');
      setEnabled(res.enabled !== false);
      setEntries(res.entries);
    } catch (err) {
      console.error('[QueueView]', err);
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await apiFetch<{ success: boolean }>(`/api/queue/${id}`, { method: 'DELETE' });
      setEntries((prev) => prev.filter((e) => e.id !== id));
    } catch (err) {
      console.error('[QueueView delete]', err);
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className={queueStyles.page}>
        <p className={queueStyles.pageMeta}>加载中…</p>
      </div>
    );
  }

  if (!enabled) {
    return (
      <div className={queueStyles.page}>
        <h1 className={queueStyles.pageTitle}>待入库队列</h1>
        <p className={queueStyles.empty}>队列不可用（部署环境无本地 Obsidian 路径）</p>
      </div>
    );
  }

  return (
    <div className={queueStyles.page}>
      <h1 className={queueStyles.pageTitle}>待入库队列</h1>
      <p className={queueStyles.pageMeta}>待处理：{entries.length} 条</p>
      {entries.length === 0 ? (
        <p className={queueStyles.empty}>
          队列为空。在 Feed 页点击卡片上的「保存」即可加入待入库列表。
        </p>
      ) : (
        <div className={queueStyles.list}>
          {entries.map((entry) => (
            <QueueItem
              key={entry.id}
              entry={entry}
              onDelete={(id) => void handleDelete(id)}
              deleting={deletingId === entry.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}
