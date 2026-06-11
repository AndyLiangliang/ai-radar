import type { FeedItem, SourceFeed } from '../types.js';
import { fetchJson } from './fetchJson.js';

const OSS_INSIGHT_URL =
  'https://api.ossinsight.io/q/trending-repos?period=past_24_hours&language=All';

const ITEM_LIMIT = 15;

interface OssRow {
  repo_name: string;
  description?: string | null;
  stars?: number;
  language?: string | null;
}

interface OssResponse {
  data?: OssRow[];
}

export async function fetchOssFeed(): Promise<SourceFeed> {
  if (process.env.TIER0_SIMULATE_OSS_ERROR === '1') {
    return { error: '请求超时' };
  }
  try {
    const body = await fetchJson<OssResponse>(OSS_INSIGHT_URL);
    if (!Array.isArray(body.data) || body.data.length === 0) {
      return { error: '暂无数据' };
    }
    const items: FeedItem[] = body.data.slice(0, ITEM_LIMIT).map((row) => ({
      id: row.repo_name,
      title: row.repo_name,
      description: row.description ?? undefined,
      url: `https://github.com/${row.repo_name}`,
      score: row.stars ?? 0,
      language: row.language ?? undefined,
      source: 'OSS',
    }));
    return items;
  } catch {
    return { error: '请求超时' };
  }
}
