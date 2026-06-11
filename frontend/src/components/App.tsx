import type { ReactNode } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import layout from '../styles/layout.module.css';
import { Footer } from './Footer';
import { FeedGrid } from './FeedGrid';
import { Header } from './Header';
import { QueueView } from './QueueView';
import { useFeed } from '../hooks/useFeed';
import { useQueueStatus } from '../hooks/useQueueStatus';

function FeedPage() {
  const { data, loading, refreshing, cached, errors, lastUpdated, isStale, refresh } =
    useFeed();
  const { enabled: queueEnabled, total: queueTotal } = useQueueStatus();

  const initialLoading = loading && !data;
  const showFeedError = !loading && !data;

  return (
    <>
      <Header
        lastUpdated={lastUpdated}
        isStale={isStale}
        cached={cached}
        refreshing={refreshing}
        initialLoading={initialLoading}
        queueTotal={queueEnabled ? queueTotal : 0}
        onRefresh={() => refresh()}
      />
      <main className={layout.main}>
        {showFeedError ? (
          <p className={layout.feedError}>
            数据加载失败，请确认后端已启动（localhost:3001）后点「刷新」。
          </p>
        ) : null}
        <FeedGrid
          data={data}
          loading={loading}
          errors={errors}
          onRetry={refresh}
          queueEnabled={queueEnabled}
        />
      </main>
    </>
  );
}

function QueuePage() {
  const { enabled, total, reload } = useQueueStatus();

  return (
    <>
      <Header
        lastUpdated={null}
        isStale={false}
        queueTotal={enabled ? total : 0}
        onRefresh={() => reload()}
      />
      <main className={layout.main}>
        <QueueView />
      </main>
    </>
  );
}

function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className={layout.layout}>
      {children}
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <AppShell>
              <FeedPage />
            </AppShell>
          }
        />
        <Route
          path="/queue"
          element={
            <AppShell>
              <QueuePage />
            </AppShell>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
