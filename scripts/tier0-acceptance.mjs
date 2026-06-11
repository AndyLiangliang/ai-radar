/**
 * Tier 0 本地验收脚本 — 需先启动 backend: npm run dev
 * 用法: node scripts/tier0-acceptance.mjs
 */
const API = process.env.API_BASE ?? 'http://localhost:3001';

function ok(msg) {
  console.log(`  ✅ ${msg}`);
}
function fail(msg) {
  console.log(`  ❌ ${msg}`);
  return false;
}

async function getJson(path) {
  const res = await fetch(`${API}${path}`, { signal: AbortSignal.timeout(90_000) });
  const body = await res.json().catch(() => ({}));
  return { res, body };
}

async function postJson(path, payload) {
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(30_000),
  });
  const body = await res.json().catch(() => ({}));
  return { res, body };
}

async function del(path) {
  const res = await fetch(`${API}${path}`, {
    method: 'DELETE',
    signal: AbortSignal.timeout(30_000),
  });
  const body = await res.json().catch(() => ({}));
  return { res, body };
}

function isArrayFeed(v) {
  return Array.isArray(v) && v.length > 0;
}

function isErrorFeed(v) {
  return v && typeof v === 'object' && !Array.isArray(v) && typeof v.error === 'string';
}

async function testHealth() {
  console.log('\n[0] 后端是否在线');
  try {
    const { res, body } = await getJson('/api/health');
    if (!res.ok || !body.ok) return fail(`health 失败 HTTP ${res.status}`);
    ok('GET /api/health → ok');
    return true;
  } catch (e) {
    fail(`无法连接 ${API}，请先在 backend 目录执行 npm run dev`);
    console.error(`     ${e.message}`);
    return false;
  }
}

async function testFeedThreeSources() {
  console.log('\n[1] 三列真实数据 GET /api/feed');
  const { res, body } = await getJson('/api/feed');
  if (!res.ok) return fail(`HTTP ${res.status}`);

  let pass = true;
  for (const key of ['hn', 'oss', 'lobsters']) {
    const feed = body[key];
    if (isArrayFeed(feed)) {
      ok(`${key}: ${feed.length} 条`);
    } else if (isErrorFeed(feed)) {
      fail(`${key}: 降级 ${feed.error}（Tier0 要求至少 2 源同时有数据，请重试）`);
      pass = false;
    } else {
      fail(`${key}: 格式异常`);
      pass = false;
    }
  }
  const sourcesOk = ['hn', 'oss', 'lobsters'].filter((k) => isArrayFeed(body[k])).length;
  if (sourcesOk < 2) {
    fail(`仅 ${sourcesOk} 源成功，Tier0 建议三源均可用或至少 2 源`);
    pass = false;
  } else if (sourcesOk === 3) {
    ok('三源均有数据');
  } else {
    ok(`${sourcesOk}/3 源有数据（可接受，继续测降级）`);
  }
  return pass;
}

async function testCacheColdThenHit() {
  console.log('\n[2] 缓存（冷启动 → 命中）');
  console.log('  提示：请在本脚本运行前刚启动 backend，或重启 backend 后立刻运行');
  const a = await getJson('/api/feed');
  const b = await getJson('/api/feed');
  if (!a.res.ok || !b.res.ok) return fail('feed 请求失败');

  ok(`第 1 次 cached=${a.body.cached}`);
  ok(`第 2 次 cached=${b.body.cached}`);

  if (b.body.cached !== true) {
    fail('第 2 次应为 cached=true');
    return false;
  }
  if (a.body.cached === true && b.body.cached === true) {
    ok('缓存已预热（两次均为 true）；冷启动 cached=false 请重启 backend 后单独再跑一次本段');
  } else if (a.body.cached === false && b.body.cached === true) {
    ok('冷启动 false → 命中 true，路径正确');
  }
  return true;
}

async function testQueue() {
  console.log('\n[3] 队列 POST / GET / 防重复 / DELETE');
  const testUrl = `https://tier0-test.example/${Date.now()}`;
  const payload = {
    title: 'Tier0 验收测试条目',
    url: testUrl,
    source: 'HN',
    metric: '1pts',
    note: '自动验收脚本写入，可删',
  };

  const q0 = await getJson('/api/queue');
  if (!q0.res.ok) return fail(`GET queue HTTP ${q0.status}`);
  if (q0.body.enabled === false) {
    fail('QUEUE_PATH 未生效，请检查 backend/.env 并用 npm run dev 启动');
    return false;
  }
  ok('队列 enabled=true');

  const post1 = await postJson('/api/queue', payload);
  if (!post1.res.ok || !post1.body.success) {
    return fail(`POST 失败 HTTP ${post1.status} ${post1.body.error ?? ''}`);
  }
  ok('POST 保存成功');

  const post2 = await postJson('/api/queue', payload);
  if (post2.res.status !== 409) {
    fail(`防重复应 409，实际 ${post2.status}`);
    return false;
  }
  ok('重复 URL → 409');

  const q1 = await getJson('/api/queue');
  const entry = q1.body.entries?.find((e) => e.url === testUrl);
  if (!entry) return fail('GET 列表中找不到刚保存的条目');
  ok(`GET 列表含测试条目 id=${entry.id}`);

  const delRes = await del(`/api/queue/${entry.id}`);
  if (!delRes.res.ok || !delRes.body.success) {
    return fail(`DELETE 失败 HTTP ${delRes.res.status}`);
  }
  ok('DELETE 成功');

  const q2 = await getJson('/api/queue');
  if (q2.body.entries?.some((e) => e.url === testUrl)) {
    return fail('删除后列表仍含该 URL');
  }
  ok('删除后列表已移除');
  return true;
}

async function main() {
  console.log('=== AI Radar Tier 0 验收 ===');
  console.log(`API: ${API}`);

  if (!(await testHealth())) {
    process.exit(1);
  }
  const r2 = await testCacheColdThenHit();
  const r1 = await testFeedThreeSources();
  const r3 = await testQueue();

  console.log('\n[4] 单源降级（需单独命令）');
  console.log('  在 backend 终端 Ctrl+C 后执行：');
  console.log('  $env:TIER0_SIMULATE_OSS_ERROR="1"; npm run dev');
  console.log('  另开终端: node scripts/tier0-acceptance.mjs --degrade-only');
  console.log('  测完去掉环境变量再 npm run dev');

  console.log('\n=== 汇总 ===');
  const all = r1 && r2 && r3;
  if (all) {
    console.log('自动项：通过（降级项见 [4] 手动命令）');
    process.exit(0);
  } else {
    console.log('自动项：存在失败，请根据 ❌ 修复');
    process.exit(1);
  }
}

async function degradeOnly() {
  console.log('\n[4] 单源降级 GET /api/feed（TIER0_SIMULATE_OSS_ERROR=1）');
  const { res, body } = await getJson('/api/feed');
  if (!res.ok) return fail(`HTTP ${res.status}`);
  if (!isArrayFeed(body.hn)) fail('hn 应仍为数组');
  else ok('hn 正常');
  if (!isErrorFeed(body.oss) || body.oss.error !== '请求超时') {
    fail(`oss 应为 { error: "请求超时" }，实际 ${JSON.stringify(body.oss)}`);
    process.exit(1);
  }
  ok('oss 降级');
  if (!isArrayFeed(body.lobsters)) fail('lobsters 应仍为数组');
  else ok('lobsters 正常');
  console.log('\n✅ 单源降级验收通过');
  process.exit(0);
}

if (process.argv.includes('--degrade-only')) {
  testHealth().then((h) => {
    if (h) void degradeOnly();
    else process.exit(1);
  });
} else {
  main();
}
