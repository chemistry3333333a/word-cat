import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name).split('\\').join('/')]);
const listed = [...readFileSync('sw.js', 'utf8').matchAll(/'([^']+)'/g)].map(m => m[1]).filter(f => f !== './' && f.includes('.') && !f.startsWith('eng-word'));

test('every cached file exists', () => { for (const f of listed) assert.ok(existsSync(f), f); });
test('every app file is cached', () => {
  const app = ['index.html', 'manifest.webmanifest', ...['css', 'js', 'data', 'icons'].flatMap(walk)].filter(f => !f.endsWith('desktop.ini'));
  for (const f of app) assert.ok(listed.includes(f), `missing in sw.js: ${f}`);
});
import { computeCacheName } from '../scripts/sw-version.mjs';
test('final review I3: CACHE name matches current file contents (run npm run sw-version after edits)', () => {
  const m = readFileSync('sw.js', 'utf8').match(/const CACHE = '([^']+)'/);
  assert.equal(m[1], computeCacheName());
});
test('final review I3: install bypasses HTTP cache', () => assert.match(readFileSync('sw.js', 'utf8'), /cache: 'reload'/));
