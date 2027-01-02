import { CURRICULUM_MODULES, MODULE_REFERENCES } from '../packages/shared/dist/index.js';

const CONCURRENCY = 4;
const TIMEOUT_MS = 10_000;

const urls = Array.from(
  new Set(
    CURRICULUM_MODULES.flatMap((mod) => {
      const refs = mod.references ?? MODULE_REFERENCES[mod.id] ?? [];
      return refs.map((r) => r.url);
    })
  )
).sort();

async function checkUrl(url) {
  for (const method of ['HEAD', 'GET']) {
    try {
      const res = await fetch(url, {
        method,
        redirect: 'follow',
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: { 'User-Agent': 'LearnAboutAI-LinkChecker/1.0' },
      });
      if (res.ok) return { url, ok: true, status: res.status };
      if (method === 'HEAD' && (res.status === 405 || res.status === 403)) continue;
      return { url, ok: false, status: res.status };
    } catch (err) {
      if (method === 'GET') {
        return { url, ok: false, status: err instanceof Error ? err.message : String(err) };
      }
    }
  }
  return { url, ok: false, status: 'unreachable' };
}

const failures = [];
let cursor = 0;

async function worker() {
  while (cursor < urls.length) {
    const idx = cursor;
    cursor += 1;
    const result = await checkUrl(urls[idx]);
    if (!result.ok) {
      failures.push(result);
    }
  }
}

await Promise.all(Array.from({ length: Math.min(CONCURRENCY, urls.length) }, () => worker()));

if (failures.length > 0) {
  console.error(`Reference link check failed (${failures.length}/${urls.length}):`);
  for (const f of failures) {
    console.error(`  - ${f.url} -> ${f.status}`);
  }
  process.exit(1);
}

console.log(`✓ Reference link check OK: all ${urls.length} URL(s) returned 2xx/3xx.`);
