import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import type { FeedResponse, SourceName } from '../types';
import { isSourceFeedError } from '../types';

/** 与 backend cache.ts TTL（20min）对齐 */
const STALE_MS = 20 * 60 * 1000;

export interface UseFeedResult {
  data: FeedResponse | null;
  loading: boolean;
  refreshing: boolean;
  cached: boolean;
  errors: Record<SourceName, string | null>;
  lastUpdated: Date | null;
  isStale: boolean;
  refresh: () => void;
}

function buildErrors(data: FeedResponse | null): Record<SourceName, string | null> {
  if (!data) {
    return { HN: null, OSS: null, Lobsters: null };
  }
  return {
    HN: isSourceFeedError(data.hn) ? data.hn.error : null,
    OSS: isSourceFeedError(data.oss) ? data.oss.error : null,
    Lobsters: isSourceFeedError(data.lobsters) ? data.lobsters.error : null,
  };
}

export function useFeed(): UseFeedResult {
  const [data, setData] = useState<FeedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cached, setCached] = useState(false);
  const [isStale, setIsStale] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const load = useCallback(async (silent = false) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    try {
      const next = await apiFetch<FeedResponse>('/api/feed');
      setData(next);
      setCached(Boolean(next.cached));
      setLastUpdated(new Date(next.lastUpdated));
      setIsStale(false);
    } catch (err) {
      console.error('[useFeed]', err);
      if (!silent) {
        setData(null);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!lastUpdated) return;
    const timer = window.setTimeout(() => setIsStale(true), STALE_MS);
    return () => window.clearTimeout(timer);
  }, [lastUpdated]);

  useEffect(() => {
    const onFocus = () => {
      if (isStale) {
        void load(true);
      }
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [isStale, load]);

  const refresh = useCallback(() => {
    void load(true);
  }, [load]);

  return {
    data,
    loading,
    refreshing,
    cached,
    errors: buildErrors(data),
    lastUpdated,
    isStale,
    refresh,
  };
}
