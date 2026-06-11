import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import type { QueueResponse } from '../types';

export function useQueueStatus(): { enabled: boolean; loading: boolean; total: number; reload: () => void } {
  const [enabled, setEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);

  const reload = useCallback(() => {
    setLoading(true);
    apiFetch<QueueResponse>('/api/queue')
      .then((res) => {
        setEnabled(res.enabled !== false);
        setTotal(res.total ?? res.entries?.length ?? 0);
      })
      .catch(() => {
        setEnabled(false);
        setTotal(0);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    reload();
    const onQueueUpdated = () => reload();
    window.addEventListener('ai-radar-queue-updated', onQueueUpdated);
    return () => window.removeEventListener('ai-radar-queue-updated', onQueueUpdated);
  }, [reload]);

  return { enabled, loading, total, reload };
}
