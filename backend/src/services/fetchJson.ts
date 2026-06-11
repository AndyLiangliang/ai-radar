const DEFAULT_TIMEOUT_MS = 15_000;

function resolveTimeoutMs(override?: number): number {
  const env = process.env.FEED_FETCH_TIMEOUT_MS;
  if (env) {
    const n = Number(env);
    if (!Number.isNaN(n) && n > 0) return n;
  }
  return override ?? DEFAULT_TIMEOUT_MS;
}

export async function fetchJson<T>(
  url: string,
  timeoutMs?: number,
): Promise<T> {
  const ms = resolveTimeoutMs(timeoutMs);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'AI-Radar/0.1 (local-dev; +https://github.com)',
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('timeout');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
