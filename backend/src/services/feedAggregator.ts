import type { FeedResponse } from '../types.js';
import { fetchHnFeed } from './hnAlgolia.js';
import { fetchLobstersFeed } from './lobsters.js';
import { fetchOssFeed } from './ossInsight.js';

export async function fetchAllFeeds(): Promise<FeedResponse> {
  const [hnResult, ossResult, lobstersResult] = await Promise.allSettled([
    fetchHnFeed(),
    fetchOssFeed(),
    fetchLobstersFeed(),
  ]);

  const hn = hnResult.status === 'fulfilled' ? hnResult.value : { error: '请求超时' };
  const oss = ossResult.status === 'fulfilled' ? ossResult.value : { error: '请求超时' };
  const lobsters =
    lobstersResult.status === 'fulfilled' ? lobstersResult.value : { error: '请求超时' };

  return {
    hn,
    oss,
    lobsters,
    cached: false,
    lastUpdated: new Date().toISOString(),
  };
}
