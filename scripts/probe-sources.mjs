/**
 * AI Radar — data source probe
 * Tests HN (Algolia + topstories), Reddit r/MachineLearning, GitHub options
 */

const KEYWORDS_EN = [
  'AI', 'LLM', 'Agent', 'OpenAI', 'Claude', 'DeepSeek', 'GPT', 'model',
  'prompt', 'training', 'open-source', 'transformer', 'Llama', 'Mistral',
  'Gemini', 'Anthropic', 'inference', 'RAG', 'fine-tun', 'CUDA', 'Hugging Face',
];
const KEYWORDS_ZH = ['大模型', '人工智能', '智能体', '开源'];

function matchesKeywords(title) {
  const t = title || '';
  const lower = t.toLowerCase();
  for (const kw of KEYWORDS_EN) {
    if (kw.length <= 2) {
      if (lower.includes(kw.toLowerCase())) return kw;
    } else if (lower.includes(kw.toLowerCase())) return kw;
  }
  for (const kw of KEYWORDS_ZH) {
    if (t.includes(kw)) return kw;
  }
  return null;
}

async function timedFetch(url, options = {}) {
  const start = Date.now();
  try {
    const res = await fetch(url, {
      ...options,
      signal: AbortSignal.timeout(8000),
    });
    const ms = Date.now() - start;
    const contentType = res.headers.get('content-type') || '';
    let body;
    if (contentType.includes('json')) {
      body = await res.json();
    } else {
      body = await res.text();
    }
    return { ok: res.ok, status: res.status, ms, body, error: null };
  } catch (e) {
    return { ok: false, status: 0, ms: Date.now() - start, body: null, error: String(e.message || e) };
  }
}

function summarizeItems(items, titleKey = 'title') {
  const withKw = items.filter((i) => matchesKeywords(i[titleKey]));
  return {
    total: items.length,
    matched: withKw.length,
    matchRate: items.length ? ((withKw.length / items.length) * 100).toFixed(1) + '%' : 'N/A',
    samples: withKw.slice(0, 3).map((i) => ({ title: i[titleKey]?.slice(0, 80), url: i.url || i.link })),
  };
}

async function probeHNAlgolia() {
  const url =
    'https://hn.algolia.com/api/v1/search?query=AI+OR+LLM+OR+GPT+OR+OpenAI+OR+Claude&tags=story&hitsPerPage=30';
  const r = await timedFetch(url);
  if (!r.ok || !r.body?.hits) {
    return { name: 'HN Algolia Search', status: 'FAIL', latencyMs: r.ms, error: r.error || `HTTP ${r.status}`, detail: null };
  }
  const items = r.body.hits.map((h) => ({
    title: h.title,
    url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
    score: h.points,
  }));
  const summary = summarizeItems(items);
  return {
    name: 'HN Algolia Search',
    status: summary.total >= 10 ? 'PASS' : 'DEGRADED',
    latencyMs: r.ms,
    error: null,
    detail: summary,
  };
}

async function probeHNTopStories() {
  const listRes = await timedFetch('https://hacker-news.firebaseio.com/v0/topstories.json');
  if (!listRes.ok || !Array.isArray(listRes.body)) {
    return { name: 'HN topstories + filter', status: 'FAIL', latencyMs: listRes.ms, error: listRes.error || `HTTP ${listRes.status}`, detail: null };
  }
  const ids = listRes.body.slice(0, 50);
  const start = Date.now();
  const items = [];
  for (const id of ids) {
    const itemRes = await timedFetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`);
    if (itemRes.ok && itemRes.body?.title) {
      items.push({
        title: itemRes.body.title,
        url: itemRes.body.url || `https://news.ycombinator.com/item?id=${id}`,
        score: itemRes.body.score,
      });
    }
  }
  const ms = Date.now() - start;
  const summary = summarizeItems(items);
  return {
    name: 'HN topstories + filter',
    status: summary.matched >= 5 ? 'PASS' : summary.matched >= 2 ? 'DEGRADED' : 'FAIL',
    latencyMs: ms,
    error: null,
    detail: { ...summary, note: '50 sequential item fetches — slow for cold cache' },
  };
}

async function probeReddit() {
  const url = 'https://www.reddit.com/r/MachineLearning.json?limit=25';
  const r = await timedFetch(url, {
    headers: {
      'User-Agent': 'AI-Radar-Probe/0.1 (Vibe Coding MVP; contact: local-dev)',
    },
  });
  if (!r.ok || !r.body?.data?.children) {
    return {
      name: 'Reddit r/MachineLearning',
      status: 'FAIL',
      latencyMs: r.ms,
      error: r.error || `HTTP ${r.status}`,
      detail: r.body && typeof r.body === 'string' ? r.body.slice(0, 200) : null,
    };
  }
  const items = r.body.data.children.map((c) => ({
    title: c.data.title,
    url: c.data.url?.startsWith('http') ? c.data.url : `https://reddit.com${c.data.permalink}`,
    score: c.data.score,
  }));
  const summary = summarizeItems(items);
  return {
    name: 'Reddit r/MachineLearning',
    status: summary.total >= 10 ? 'PASS' : 'DEGRADED',
    latencyMs: r.ms,
    error: null,
    detail: { ...summary, note: 'Subreddit already AI-focused; filter optional' },
  };
}

async function probeGitHubTrendingThirdParty() {
  const endpoints = [
    { label: 'gh-trending-api (raw)', url: 'https://gh-trending-api.herokuapp.com/repositories?language=python&since=daily' },
    { label: 'gitHubTrendingAPI', url: 'https://github-trending-api.now.sh/repositories?language=python&since=daily' },
  ];
  const results = [];
  for (const ep of endpoints) {
    const r = await timedFetch(ep.url);
    results.push({
      label: ep.label,
      ok: r.ok,
      status: r.status,
      ms: r.ms,
      count: Array.isArray(r.body) ? r.body.length : null,
      error: r.error,
      sample: Array.isArray(r.body) && r.body[0] ? r.body[0].name || r.body[0].full_name : null,
    });
  }
  const working = results.find((x) => x.ok && x.count > 0);
  return {
    name: 'GitHub Trending (3rd party)',
    status: working ? 'PASS' : 'FAIL',
    latencyMs: working?.ms ?? results[0]?.ms,
    error: working ? null : 'No third-party trending endpoint responded with data',
    detail: results,
  };
}

async function probeGitHubSearch() {
  const url =
    'https://api.github.com/search/repositories?q=machine+learning+in:name,description,readme&sort=stars&order=desc&per_page=15';
  const r = await timedFetch(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'AI-Radar-Probe/0.1',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });
  if (!r.ok || !r.body?.items) {
    return {
      name: 'GitHub Search API (official)',
      status: r.status === 403 ? 'DEGRADED' : 'FAIL',
      latencyMs: r.ms,
      error: r.error || `HTTP ${r.status} — ${r.body?.message || 'no items'}`,
      detail: r.body?.documentation_url ? { hint: 'May need GITHUB_TOKEN for rate limit' } : null,
    };
  }
  const items = r.body.items.map((i) => ({
    title: i.full_name,
    url: i.html_url,
    score: i.stargazers_count,
  }));
  const summary = summarizeItems(items, 'title');
  return {
    name: 'GitHub Search API (official)',
    status: 'PASS',
    latencyMs: r.ms,
    error: null,
    detail: {
      total: summary.total,
      matched: summary.matched,
      matchRate: summary.matchRate,
      rateLimit: {
        remaining: r.body.items.length ? '(check response headers in prod)' : undefined,
      },
      samples: items.slice(0, 3).map((i) => ({ title: i.title, url: i.url, score: i.score })),
      note: 'Not "trending" but official + stable; token recommended for production',
    },
  };
}

async function probeOSSInsight() {
  const url = 'https://api.ossinsight.io/q/trending-repos?period=past_24_hours&language=All';
  const r = await timedFetch(url);
  if (!r.ok || !Array.isArray(r.body?.data)) {
    return { name: 'OSS Insight Trending', status: 'FAIL', latencyMs: r.ms, error: r.error || `HTTP ${r.status}`, detail: null };
  }
  const items = r.body.data.slice(0, 25).map((row) => ({
    title: row.repo_name,
    url: `https://github.com/${row.repo_name}`,
    score: row.stars,
  }));
  const summary = summarizeItems(items, 'title');
  return {
    name: 'OSS Insight Trending',
    status: items.length >= 10 ? 'PASS' : 'DEGRADED',
    latencyMs: r.ms,
    error: null,
    detail: { ...summary, samples: items.slice(0, 3), note: 'Recommended GitHub Trending replacement' },
  };
}

async function probeLobstersAI() {
  const url = 'https://lobste.rs/t/ai.json';
  const r = await timedFetch(url);
  if (!r.ok || !Array.isArray(r.body)) {
    return { name: 'Lobsters /t/ai', status: 'FAIL', latencyMs: r.ms, error: r.error || `HTTP ${r.status}`, detail: null };
  }
  const items = r.body.map((row) => ({
    title: row.title || row.short_id,
    url: row.url || row.comments_url,
    score: row.score,
  }));
  return {
    name: 'Lobsters /t/ai',
    status: items.length >= 10 ? 'PASS' : 'DEGRADED',
    latencyMs: r.ms,
    error: null,
    detail: { total: items.length, samples: items.slice(0, 3), note: 'Reddit replacement when Reddit blocked' },
  };
}

async function main() {
  console.log('=== AI Radar Source Probe ===');
  console.log('Time:', new Date().toISOString());
  console.log('');

  const probes = [
    probeHNAlgolia,
    probeHNTopStories,
    probeReddit,
    probeGitHubTrendingThirdParty,
    probeGitHubSearch,
    probeOSSInsight,
    probeLobstersAI,
  ];

  const results = [];
  for (const fn of probes) {
    const r = await fn();
    results.push(r);
    console.log(`--- ${r.name} ---`);
    console.log(`Status: ${r.status} | Latency: ${r.latencyMs}ms`);
    if (r.error) console.log(`Error: ${r.error}`);
    if (r.detail) console.log('Detail:', JSON.stringify(r.detail, null, 2));
    console.log('');
  }

  console.log('=== SUMMARY ===');
  for (const r of results) {
    console.log(`${r.status.padEnd(9)} ${r.name} (${r.latencyMs}ms)`);
  }

  const recommendation = {
    hn: results.find((r) => r.name.startsWith('HN Algolia'))?.status === 'PASS' ? 'Use Algolia HN Search API' : 'Use topstories fallback',
    reddit: results.find((r) => r.name.startsWith('Reddit'))?.status,
    githubTrending3p: results.find((r) => r.name.startsWith('GitHub Trending'))?.status,
    github: results.find((r) => r.name.startsWith('OSS Insight'))?.status === 'PASS'
      ? 'Use OSS Insight trending API'
      : results.find((r) => r.name.startsWith('GitHub Search'))?.status === 'PASS'
        ? 'Use GitHub Search API (+ token in prod)'
        : 'GitHub source needs fallback UI',
    community: results.find((r) => r.name.startsWith('Reddit'))?.status === 'PASS'
      ? 'Use Reddit r/MachineLearning'
      : results.find((r) => r.name.startsWith('Lobsters'))?.status === 'PASS'
        ? 'Use Lobsters /t/ai (Reddit blocked on this network)'
        : 'Community source needs fallback',
    mvpTriad: 'HN Algolia + OSS Insight + Lobsters /t/ai',
  };
  console.log('\nRecommendation:', JSON.stringify(recommendation, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
