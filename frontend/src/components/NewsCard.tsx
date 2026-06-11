import card from '../styles/card.module.css';
import type { FeedItem } from '../types';
import { SaveButton } from './SaveButton';

interface NewsCardProps {
  item: FeedItem;
  rank: number;
  queueEnabled: boolean;
}

function scoreLabel(item: FeedItem): string | null {
  if (!item.score || item.score <= 0) return null;
  if (item.source === 'OSS') return `${item.score}★`;
  return `${item.score}pts`;
}

export function NewsCard({ item, rank, queueEnabled }: NewsCardProps) {
  const score = scoreLabel(item);

  return (
    <article className={card.card}>
      <span className={card.rank} aria-hidden="true">
        {rank}
      </span>
      <div className={card.titleWrap}>
        <a
          className={`${card.title} ${card.clamp2}`}
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          {item.title}
          <span className={card.arrow} aria-hidden="true">
            →
          </span>
        </a>
      </div>
      {score ? <span className={card.score}>{score}</span> : null}
      {item.description ? (
        <p className={card.description}>{item.description}</p>
      ) : null}
      <SaveButton item={item} queueEnabled={queueEnabled} />
    </article>
  );
}
