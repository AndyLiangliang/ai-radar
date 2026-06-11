import card from '../styles/card.module.css';

export function SkeletonCard() {
  return (
    <div className={card.skeleton} aria-hidden="true">
      <div className={card.skeletonRank} />
      <div className={card.skeletonTitle} />
      <div className={card.skeletonScore} />
    </div>
  );
}
