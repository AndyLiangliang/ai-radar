import type { FeedItem, FeedResponse, QueueEntry } from '../types';

/** 手动测试：把某一源改为 true，该列显示错误态 */
export const MOCK_FAULTS = {
  hn: false,
  oss: false,
  lobsters: false,
} as const;

const MOCK_ERROR_MESSAGE = '请求超时';

export type MockSourceKey = keyof typeof MOCK_FAULTS;

function hnItems(): FeedItem[] {
  const titles = [
    'Claude introduces MCP Skills — a new way to extend AI',
    'Show HN: I built a local-first vector search engine',
    'Why we moved from vector DB back to Postgres',
    'A proxy that routes simple LLM tasks to cheaper models',
    'Prompt politeness affects LLM accuracy (2025)',
    'Open-source toolkit for building agent workflows',
    'DeepSeek R2 benchmarks vs GPT-4 class models',
    'Ask HN: How are you evaluating AI coding tools?',
    'Fine-tuning Llama 3 for domain-specific RAG',
    'The case against vector-only retrieval stacks',
  ];
  return titles.map((title, i) => ({
    id: `hn-${i + 1}`,
    title,
    url: `https://news.ycombinator.com/item?id=${470000 + i}`,
    score: 320 - i * 18,
    source: 'HN' as const,
  }));
}

function ossItems(): FeedItem[] {
  const repos = [
    { name: 'langchain-ai/langgraph', desc: 'Build resilient language agents as graphs', lang: 'Python', stars: 1200 },
    { name: 'anthropics/claude-code', desc: 'Claude Code CLI tool', lang: 'TypeScript', stars: 890 },
    { name: 'Lum1104/Understand-Anything', desc: 'Turn code into interactive knowledge graphs', lang: 'TypeScript', stars: 231 },
    { name: 'colbymchenry/codegraph', desc: 'Pre-indexed code knowledge graph for Claude Code', lang: 'TypeScript', stars: 112 },
    { name: 'rohitg00/ai-engineering-from-scratch', desc: 'Learn it. Build it. Ship it for others.', lang: 'Python', stars: 109 },
    { name: 'openai/openai-agents-python', desc: 'Lightweight multi-agent framework', lang: 'Python', stars: 980 },
    { name: 'mistralai/mistral-inference', desc: 'Official Mistral inference stack', lang: 'Python', stars: 540 },
    { name: 'huggingface/transformers', desc: 'State-of-the-art ML for PyTorch and JAX', lang: 'Python', stars: 140000 },
    { name: 'vllm-project/vllm', desc: 'High-throughput LLM serving engine', lang: 'Python', stars: 42000 },
    { name: 'Leonxlnx/taste-skill', desc: 'High-agency frontend taste for AI builders', lang: '', stars: 174 },
  ];
  return repos.map((r) => ({
    id: r.name,
    title: r.name,
    description: r.desc,
    url: `https://github.com/${r.name}`,
    score: r.stars,
    language: r.lang || undefined,
    source: 'OSS' as const,
  }));
}

function lobstersItems(): FeedItem[] {
  const posts = [
    { title: 'On the design of MCP — what works and what does not', score: 78, comments: 23 },
    { title: 'Lessons from running LLMs in production for a year', score: 65, comments: 18 },
    { title: 'The open/closed problem in AI systems', score: 14, comments: 9 },
    { title: 'Intent to Prototype: Embedding API', score: 2, comments: 4 },
    { title: 'Why we stopped using RAG for internal docs', score: 52, comments: 31 },
    { title: 'Evaluating agent frameworks beyond the hype cycle', score: 41, comments: 12 },
    { title: 'Local inference economics in 2026', score: 36, comments: 15 },
    { title: 'Postgres pgvector vs dedicated vector stores', score: 89, comments: 44 },
    { title: 'Building reliable tool-use loops with smaller models', score: 27, comments: 8 },
    { title: 'What changed in Claude Code workflows this quarter', score: 33, comments: 11 },
  ];
  return posts.map((p, i) => ({
    id: `lob-${i + 1}`,
    title: p.title,
    url: `https://lobste.rs/s/${1000 + i}`,
    score: p.score,
    comments: p.comments,
    tags: ['ai'],
    source: 'Lobsters' as const,
  }));
}

export function buildMockFeed(overrides: Partial<Record<MockSourceKey, boolean>> = {}): FeedResponse {
  const faults = { ...MOCK_FAULTS, ...overrides };
  return {
    hn: faults.hn ? { error: MOCK_ERROR_MESSAGE } : hnItems(),
    oss: faults.oss ? { error: MOCK_ERROR_MESSAGE } : ossItems(),
    lobsters: faults.lobsters ? { error: MOCK_ERROR_MESSAGE } : lobstersItems(),
    cached: false,
    lastUpdated: new Date().toISOString(),
  };
}

/** 默认 Mock feed（可被 buildMockFeed 覆盖） */
export const MOCK_FEED: FeedResponse = buildMockFeed();

export const MOCK_QUEUE: QueueEntry[] = [
  {
    id: 'q1',
    title: 'Claude introduces MCP Skills — a new way to extend AI',
    url: 'https://news.ycombinator.com/item?id=470001',
    source: 'HN',
    metric: '234pts',
    capturedAt: '2026-05-27T14:30:00+08:00',
    status: 'pending',
  },
  {
    id: 'q2',
    title: 'langchain-ai/langgraph',
    url: 'https://github.com/langchain-ai/langgraph',
    source: 'OSS',
    metric: '1200★',
    capturedAt: '2026-05-27T14:32:00+08:00',
    note: 'Agent graph patterns worth ingesting',
    status: 'pending',
  },
];
