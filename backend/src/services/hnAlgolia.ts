import type { FeedItem, SourceFeed } from '../types.js';
import { fetchJson } from './fetchJson.js';

const HN_ALGOLIA_URL =
  'https://hn.algolia.com/api/v1/search?query=AI+OR+LLM+OR+GPT+OR+OpenAI+OR+Claude&tags=story&hitsPerPage=30';

const ITEM_LIMIT = 15;

interface HnHit {
  objectID: string;
  title: string | null;
  url: string | null;
  points?: number;
}

interface HnSearchResponse {
  hits?: HnHit[];
}

export async function fetchHnFeed(): Promise<SourceFeed> {
  try {
    const body = await fetchJson<HnSearchResponse>(HN_ALGOLIA_URL);
    if (!body.hits?.length) {
      return { error: '暂无数据' };
    }
    const items: FeedItem[] = body.hits
      .filter((h) => h.title)
      .slice(0, ITEM_LIMIT)
      .map((h) => ({
        id: h.objectID,
        title: h.title!,
        url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
        score: h.points ?? 0,
        source: 'HN',
      }));
    return items;
  } catch {
    return { error: '请求超时' };
  }
}
