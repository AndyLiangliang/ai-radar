import grid from '../styles/grid.module.css';
import type { FeedResponse } from '../types';
import { CardColumn } from './CardColumn';

interface FeedGridProps {
  data: FeedResponse | null;
  loading: boolean;
  errors: { HN: string | null; OSS: string | null; Lobsters: string | null };
  onRetry?: () => void;
  queueEnabled: boolean;
}

export function FeedGrid({ data, loading, errors, onRetry, queueEnabled }: FeedGridProps) {
  return (
    <div className={grid.grid}>
      <CardColumn
        sourceKey="hn"
        feed={data?.hn}
        loading={loading}
        errorOverride={errors.HN}
        onRetry={onRetry}
        queueEnabled={queueEnabled}
      />
      <CardColumn
        sourceKey="oss"
        feed={data?.oss}
        loading={loading}
        errorOverride={errors.OSS}
        onRetry={onRetry}
        queueEnabled={queueEnabled}
      />
      <CardColumn
        sourceKey="lobsters"
        feed={data?.lobsters}
        loading={loading}
        errorOverride={errors.Lobsters}
        onRetry={onRetry}
        queueEnabled={queueEnabled}
      />
    </div>
  );
}
