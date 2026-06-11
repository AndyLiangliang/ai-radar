import type { FeedItem, SourceFeed } from '../types.js';
import { fetchJson } from './fetchJson.js';

const LOBSTERS_URL = 'https://lobste.rs/t/ai.json';

const ITEM_LIMIT = 15;

interface LobstersPost {
  short_id: string;
  title?: string | null;
  url?: string | null;
  comments_url?: string | null;
  score?: number;
  comment_count?: number;
  tags?: string[];
}

export async function fetchLobstersFeed(): Promise<SourceFeed> {
  try {
    const body = await fetchJson<LobstersPost[]>(LOBSTERS_URL);
    if (!Array.isArray(body) || body.length === 0) {
      return { error: '暂无数据' };
    }
    const items: FeedItem[] = body.slice(0, ITEM_LIMIT).map((row) => ({
      id: row.short_id,
      title: row.title || row.short_id,
      url: row.url || row.comments_url || `https://lobste.rs/s/${row.short_id}`,
      score: row.score ?? 0,
      comments: row.comment_count,
      tags: row.tags,
      source: 'Lobsters',
    }));
    return items;
  } catch {
    return { error: '请求超时' };
  }
}
