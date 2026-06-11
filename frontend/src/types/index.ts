export type SourceName = 'HN' | 'OSS' | 'Lobsters';

export type FeedSourceKey = 'hn' | 'oss' | 'lobsters';

export interface FeedItem {
  id: string;
  title: string;
  url: string;
  score: number;
  source: SourceName;
  description?: string;
  language?: string;
  comments?: number;
  tags?: string[];
}

export type SourceFeed = FeedItem[] | { error: string };

export interface FeedResponse {
  hn: SourceFeed;
  oss: SourceFeed;
  lobsters: SourceFeed;
  cached: boolean;
  lastUpdated: string;
}

export interface QueueEntry {
  id: string;
  title: string;
  url: string;
  source: SourceName;
  metric: string;
  capturedAt: string;
  note?: string;
  status: 'pending' | 'ingested' | 'skipped';
  wikiLink?: string;
}

export interface QueueResponse {
  entries: QueueEntry[];
  total: number;
  enabled?: boolean;
}

export interface SaveRequest {
  title: string;
  url: string;
  source: SourceName;
  metric: string;
  note?: string;
}

export function formatMetric(source: SourceName, score: number): string {
  return source === 'OSS' ? `${score}★` : `${score}pts`;
}

export function isSourceFeedError(feed: SourceFeed): feed is { error: string } {
  return !Array.isArray(feed);
}
