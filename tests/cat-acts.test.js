import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ACTS, nextAct, tapAct, strollTo } from '../js/core/cat-acts.js';

test('every act has a line, a style, and a unique name', () => {
  const css = readFileSync(new URL('../css/live-cat.css', import.meta.url), 'utf8');
  assert.equal(new Set(ACTS.map(a => a.id)).size, ACTS.length);
  for (const a of ACTS) { assert.ok(a.line && a.ms > 0, a.id); assert.ok(css.includes(`.act-${a.id}`), a.id); if (a.prop) assert.ok(css.includes(a.prop), a.prop); }
});
test('never the same act twice in a row, no sleeping when petted, every act turns up', () => {
  const seen = new Set();
  let last = '';
  for (let i = 0; i < 3000; i++) { const a = nextAct(last, i % 24); assert.notEqual(a.id, last); last = a.id; seen.add(a.id); }
  assert.equal(seen.size, ACTS.length + 1);
  for (let i = 0; i < 300; i++) { const a = tapAct(last); assert.ok(a.id !== last && a.id !== 'sleep'); last = a.id; }
});
test('a stroll stays inside the yard and is long enough to see', () => {
  for (let i = 0; i < 500; i++) { const x = -90 + (i % 180) * .8, to = strollTo(x, -90, 50); assert.ok(to >= -90 && to <= 50 && Math.abs(to - x) >= 29); }
  assert.equal(strollTo(0, 0, 0), 0);
});
