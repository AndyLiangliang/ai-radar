import { NavLink } from 'react-router-dom';
import layout from '../styles/layout.module.css';

interface HeaderProps {
  lastUpdated: Date | null;
  isStale: boolean;
  cached?: boolean;
  refreshing?: boolean;
  initialLoading?: boolean;
  queueTotal?: number;
  onRefresh?: () => void;
}

function formatAgo(date: Date | null): string {
  if (!date) return '—';
  const mins = Math.floor((Date.now() - date.getTime()) / 60000);
  if (mins < 1) return '刚刚';
  return `${mins} 分钟前`;
}

export function Header({
  lastUpdated,
  isStale,
  cached = false,
  refreshing = false,
  initialLoading = false,
  queueTotal = 0,
  onRefresh,
}: HeaderProps) {
  const queueLabel = queueTotal > 0 ? `Queue (${queueTotal})` : 'Queue';

  return (
    <header className={layout.header}>
      <div className={layout.brand}>AI Radar</div>
      <nav className={layout.nav}>
        <NavLink
          to="/"
          className={({ isActive }) => (isActive ? layout.navActive : layout.navLink)}
          end
        >
          Feed
        </NavLink>
        <NavLink
          to="/queue"
          className={({ isActive }) => (isActive ? layout.navActive : layout.navLink)}
        >
          {queueLabel}
        </NavLink>
      </nav>
      <div className={layout.status}>
        <div className={layout.statusTags} aria-live="polite">
          {initialLoading ? (
            <span className={layout.statusTag}>获取中…</span>
          ) : (
            <>
              <span className={layout.statusTag}>更新 {formatAgo(lastUpdated)}</span>
              {cached ? <span className={layout.statusTag}>缓存</span> : null}
              {isStale ? (
                <span className={`${layout.statusTag} ${layout.statusWarn}`}>可能过期</span>
              ) : null}
              {refreshing ? <span className={layout.statusTag}>刷新中</span> : null}
            </>
          )}
        </div>
        {onRefresh ? (
          <button type="button" className={layout.refreshBtn} onClick={onRefresh}>
            刷新
          </button>
        ) : null}
      </div>
    </header>
  );
}
