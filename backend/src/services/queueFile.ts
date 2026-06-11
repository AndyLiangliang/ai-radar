import { createHash } from 'node:crypto';
import { access, readFile, writeFile } from 'node:fs/promises';
import type { QueueEntry, SaveRequest, SourceName } from '../types.js';

const PENDING_HEADER = '## pending';
const INGESTED_HEADER = '## ingested';

const QUEUE_TEMPLATE = `# AI Radar — 待入库队列

> 触发词：「处理 Inbox 队列」

## pending

## ingested

`;

const LINE_RE =
  /^- \[ \] \[(.+?)\]\((.+?)\) — (HN|OSS|Lobsters) \((.+?)\) \| (.+)$/;

export function queueEntryId(url: string): string {
  return createHash('sha256').update(url).digest('hex').slice(0, 12);
}

function getQueuePath(): string | null {
  const path = process.env.QUEUE_PATH?.trim();
  return path || null;
}

export function isQueueEnabled(): boolean {
  return Boolean(getQueuePath());
}

async function ensureQueueFile(path: string): Promise<string> {
  try {
    await access(path);
    return await readFile(path, 'utf8');
  } catch {
    await writeFile(path, QUEUE_TEMPLATE, 'utf8');
    return QUEUE_TEMPLATE;
  }
}

function parsePendingSection(content: string): { entries: QueueEntry[]; body: string } {
  const pendingIdx = content.indexOf(PENDING_HEADER);
  if (pendingIdx === -1) {
    return { entries: [], body: content };
  }

  const afterPending = pendingIdx + PENDING_HEADER.length;
  const ingestedIdx = content.indexOf(INGESTED_HEADER, afterPending);
  const sectionEnd = ingestedIdx === -1 ? content.length : ingestedIdx;
  const section = content.slice(afterPending, sectionEnd);

  const entries: QueueEntry[] = [];
  const lines = section.split('\n');
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const match = line.match(LINE_RE);
    if (match) {
      const [, title, url, source, metric, capturedAt] = match;
      let note: string | undefined;
      const next = lines[i + 1];
      if (next?.startsWith('  > ')) {
        note = next.slice(4).trim();
        i += 1;
      }
      entries.push({
        id: queueEntryId(url),
        title,
        url,
        source: source as SourceName,
        metric,
        capturedAt: capturedAt.trim(),
        note,
        status: 'pending',
      });
    }
    i += 1;
  }

  return { entries, body: content };
}

function formatTimestamp(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatQueueLine(req: SaveRequest): string {
  const ts = formatTimestamp();
  let block = `- [ ] [${req.title}](${req.url}) — ${req.source} (${req.metric}) | ${ts}`;
  if (req.note?.trim()) {
    block += `\n  > ${req.note.trim()}`;
  }
  return block;
}

export async function listPendingEntries(): Promise<QueueEntry[]> {
  const path = getQueuePath();
  if (!path) return [];
  const content = await ensureQueueFile(path);
  return parsePendingSection(content).entries;
}

export async function urlExistsInQueue(url: string): Promise<boolean> {
  const path = getQueuePath();
  if (!path) return false;
  const content = await readFile(path, 'utf8');
  return content.includes(url);
}

export async function appendQueueEntry(req: SaveRequest): Promise<void> {
  const path = getQueuePath();
  if (!path) throw new Error('QUEUE_PATH not configured');

  let content = await ensureQueueFile(path);
  const line = formatQueueLine(req);

  const pendingIdx = content.indexOf(PENDING_HEADER);
  if (pendingIdx === -1) {
    content = `${content.trimEnd()}\n\n${PENDING_HEADER}\n\n${line}\n`;
  } else {
    const insertAt = pendingIdx + PENDING_HEADER.length;
    const before = content.slice(0, insertAt);
    const after = content.slice(insertAt);
    const needsNewline = !before.endsWith('\n\n') && !before.endsWith('\n');
    const gap = before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
    content = `${before}${gap}${line}\n${after}`;
  }

  await writeFile(path, content, 'utf8');
}

export async function deleteQueueEntryById(id: string): Promise<boolean> {
  const path = getQueuePath();
  if (!path) return false;

  const content = await readFile(path, 'utf8');
  const pendingIdx = content.indexOf(PENDING_HEADER);
  if (pendingIdx === -1) return false;

  const afterPending = pendingIdx + PENDING_HEADER.length;
  const ingestedIdx = content.indexOf(INGESTED_HEADER, afterPending);
  const sectionEnd = ingestedIdx === -1 ? content.length : ingestedIdx;

  const before = content.slice(0, afterPending);
  const section = content.slice(afterPending, sectionEnd);
  const after = content.slice(sectionEnd);

  const lines = section.split('\n');
  const out: string[] = [];
  let removed = false;
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const match = line.match(LINE_RE);
    if (match) {
      const url = match[2];
      const entryId = queueEntryId(url);
      if (entryId === id) {
        removed = true;
        if (lines[i + 1]?.startsWith('  > ')) {
          i += 2;
          continue;
        }
        i += 1;
        continue;
      }
    }
    out.push(line);
    i += 1;
  }

  if (!removed) return false;

  const newSection = out.join('\n');
  const normalized =
    newSection.startsWith('\n') || newSection.length === 0 ? newSection : `\n${newSection}`;
  await writeFile(path, `${before}${normalized}${after}`, 'utf8');
  return true;
}
