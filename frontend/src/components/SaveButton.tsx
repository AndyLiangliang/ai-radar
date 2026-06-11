import { useEffect, useState } from 'react';
import { apiPost } from '../api/client';
import card from '../styles/card.module.css';
import type { FeedItem, SaveRequest } from '../types';
import { formatMetric } from '../types';

type SaveState = 'idle' | 'saving' | 'saved' | 'duplicate' | 'error' | 'disabled';

interface SaveButtonProps {
  item: FeedItem;
  queueEnabled: boolean;
}

export function SaveButton({ item, queueEnabled }: SaveButtonProps) {
  const [state, setState] = useState<SaveState>('idle');
  const [showNote, setShowNote] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!queueEnabled) {
      setState((s) => (s === 'saved' || s === 'duplicate' ? s : 'disabled'));
    } else {
      setState((s) => (s === 'disabled' ? 'idle' : s));
    }
  }, [queueEnabled]);

  const handleSave = async () => {
    if (state === 'saved' || state === 'duplicate' || state === 'disabled') return;
    setState('saving');

    const payload: SaveRequest = {
      title: item.title,
      url: item.url,
      source: item.source,
      metric: formatMetric(item.source, item.score),
      note: note.trim() || undefined,
    };

    const { status, data } = await apiPost<{ success?: boolean; error?: string }>(
      '/api/queue',
      payload,
    );

    if (status === 409) {
      setState('duplicate');
      return;
    }
    if (status === 405 || !data.success) {
      setState('error');
      return;
    }
    if (status >= 200 && status < 300) {
      setState('saved');
      window.dispatchEvent(new Event('ai-radar-queue-updated'));
      return;
    }
    setState('error');
  };

  let label = '保存';
  let className = card.saveBtn;
  if (state === 'disabled') {
    label = '队列不可用';
    className = `${card.saveBtn} ${card.duplicate}`;
  }
  if (state === 'saving') label = '保存中…';
  if (state === 'saved') {
    label = '已保存';
    className = `${card.saveBtn} ${card.saved}`;
  }
  if (state === 'duplicate') {
    label = '已在队列中';
    className = `${card.saveBtn} ${card.duplicate}`;
  }
  if (state === 'error') {
    label = '保存失败，重试';
  }

  const disabled =
    state === 'saving' ||
    state === 'saved' ||
    state === 'duplicate' ||
    state === 'disabled';

  return (
    <div className={card.actions}>
      <div className={card.saveRow}>
        <button
          type="button"
          className={className}
          onClick={() => void handleSave()}
          disabled={disabled}
          title={state === 'disabled' ? '部署环境无 Obsidian 队列路径' : undefined}
        >
          {label}
        </button>
        {state === 'idle' && !showNote ? (
          <button type="button" className={card.noteToggle} onClick={() => setShowNote(true)}>
            + 备注
          </button>
        ) : null}
      </div>
      {showNote && state !== 'disabled' ? (
        <textarea
          className={card.noteInput}
          placeholder="为什么存这条？"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
        />
      ) : null}
    </div>
  );
}
