import type { FeedResponse } from '../types.js';
import { fetchAllFeeds } from './feedAggregator.js';

const TTL_MS = 20 * 60 * 1000;

interface CacheEntry {
  data: FeedResponse;
  timestamp: number;
}

type CacheState =
  | { state: 'miss' }
  | { state: 'fresh'; data: FeedResponse }
  | { state: 'stale'; data: FeedResponse };

class FeedCache {
  private entry: CacheEntry | null = null;
  private refreshing = false;

  get(): CacheState {
    if (!this.entry) return { state: 'miss' };
    const age = Date.now() - this.entry.timestamp;
    if (age < TTL_MS) {
      return { state: 'fresh', data: this.entry.data };
    }
    return { state: 'stale', data: this.entry.data };
  }

  set(data: FeedResponse): void {
    this.entry = { data, timestamp: Date.now() };
  }

  async refreshNow(): Promise<FeedResponse> {
    const data = await fetchAllFeeds();
    this.set(data);
    return data;
  }

  refreshInBackground(): void {
    if (this.refreshing) return;
    this.refreshing = true;
    void fetchAllFeeds()
      .then((data) => this.set(data))
      .catch((err) => console.error('[cache] background refresh failed', err))
      .finally(() => {
        this.refreshing = false;
      });
  }
}

export const feedCache = new FeedCache();
