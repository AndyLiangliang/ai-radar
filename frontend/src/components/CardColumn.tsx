import { useState } from 'react';
import grid from '../styles/grid.module.css';
import type { FeedSourceKey, SourceFeed } from '../types';
import { isSourceFeedError } from '../types';
import { DegradedColumn } from './DegradedColumn';
import { NewsCard } from './NewsCard';
import { SkeletonCard } from './SkeletonCard';

const COLUMN_META: Record<
  FeedSourceKey,
  { title: string; subtitle: string; headerClass: string }
> = {
  hn: {
    title: 'HN 热议',
    subtitle: 'Algolia · 约 20 分钟刷新',
    headerClass: grid.headerHn,
  },
  oss: {
    title: '开源趋势',
    subtitle: 'OSS Insight · 24 小时',
    headerClass: grid.headerOss,
  },
  lobsters: {
    title: '社区讨论',
    subtitle: 'Lobsters · /t/ai',
    headerClass: grid.headerLobsters,
  },
};

const ITEM_LIMIT = 15;
const COLLAPSED_COUNT = 8;

interface CardColumnProps {
  sourceKey: FeedSourceKey;
  feed: SourceFeed | undefined;
  loading: boolean;
  errorOverride?: string | null;
  onRetry?: () => void;
  queueEnabled: boolean;
}

function ColumnHeader({ sourceKey }: { sourceKey: FeedSourceKey }) {
  const meta = COLUMN_META[sourceKey];
  return (
    <div className={`${grid.columnHeader} ${meta.headerClass}`}>
      <h2 className={grid.columnTitle}>{meta.title}</h2>
      <p className={grid.columnSubtitle}>{meta.subtitle}</p>
    </div>
  );
}

export function CardColumn({
  sourceKey,
  feed,
  loading,
  errorOverride,
  onRetry,
  queueEnabled,
}: CardColumnProps) {
  const [expanded, setExpanded] = useState(false);

  if (loading) {
    return (
      <section className={grid.column}>
        <ColumnHeader sourceKey={sourceKey} />
        <div className={grid.list}>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </section>
    );
  }

  if (errorOverride) {
    return (
      <section className={grid.column}>
        <ColumnHeader sourceKey={sourceKey} />
        <DegradedColumn message={errorOverride} onRetry={onRetry} />
      </section>
    );
  }

  if (!feed || isSourceFeedError(feed)) {
    const message = feed && isSourceFeedError(feed) ? feed.error : '数据加载失败，请稍后刷新';
    return (
      <section className={grid.column}>
        <ColumnHeader sourceKey={sourceKey} />
        <DegradedColumn message={message} onRetry={onRetry} />
      </section>
    );
  }

  if (feed.length === 0) {
    return (
      <section className={grid.column}>
        <ColumnHeader sourceKey={sourceKey} />
        <p className={grid.empty}>暂无数据</p>
      </section>
    );
  }

  const limit = expanded ? ITEM_LIMIT : COLLAPSED_COUNT;
  const visible = feed.slice(0, limit);
  const hiddenCount = Math.min(feed.length, ITEM_LIMIT) - COLLAPSED_COUNT;
  const hasMore = !expanded && feed.length > COLLAPSED_COUNT;

  return (
    <section className={grid.column}>
      <ColumnHeader sourceKey={sourceKey} />
      <div className={grid.list}>
        {visible.map((item, index) => (
          <NewsCard
            key={item.id}
            item={item}
            rank={index + 1}
            queueEnabled={queueEnabled}
          />
        ))}
      </div>
      {hasMore ? (
        <button type="button" className={grid.expandBtn} onClick={() => setExpanded(true)}>
          展开更多（{hiddenCount}）
        </button>
      ) : null}
    </section>
  );
}
