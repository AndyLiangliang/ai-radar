import card from '../styles/card.module.css';

interface DegradedColumnProps {
  message: string;
  onRetry?: () => void;
}

export function DegradedColumn({ message, onRetry }: DegradedColumnProps) {
  return (
    <div className={card.degraded} role="alert">
      {message}
      {onRetry ? (
        <button type="button" className={card.degradedRetry} onClick={onRetry}>
          刷新
        </button>
      ) : null}
    </div>
  );
}
