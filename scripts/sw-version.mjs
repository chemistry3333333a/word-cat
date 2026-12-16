// sw.js의 CACHE 이름을 캐시 대상 파일 내용의 해시로 갱신: node scripts/sw-version.mjs
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const swPath = root + 'sw.js';

export function cachedFiles() {
  const sw = readFileSync(swPath, 'utf8');
  const list = sw.match(/const FILES = \[([\s\S]*?)\];/)[1];
  return [...list.matchAll(/'([^']+)'/g)].map(m => m[1]).filter(f => f !== './');
}

export function computeCacheName() {
  const h = createHash('sha256');
  for (const f of cachedFiles().sort()) { h.update(f); h.update(readFileSync(root + f)); }
  return 'eng-word-' + h.digest('hex').slice(0, 10);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const name = computeCacheName();
  writeFileSync(swPath, readFileSync(swPath, 'utf8').replace(/const CACHE = '[^']+'/, `const CACHE = '${name}'`));
  console.log(name);
}
