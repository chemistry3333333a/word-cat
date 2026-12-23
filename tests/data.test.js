import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const STAGES = ['e5', 'e6', 'm1', 'm2', 'm3'];
const POS = ['noun', 'verb', 'adj', 'adv', 'other'];
const load = (st) => JSON.parse(readFileSync(join(root, 'data', `words-${st}.json`), 'utf8'));
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

for (const st of STAGES) {
  test(`${st} schema`, () => {
    const arr = load(st);
    assert.ok(Array.isArray(arr));
    assert.ok(arr.length >= 480 && arr.length <= 520, `${st} length ${arr.length}`);
    for (const w of arr) {
      assert.match(w.en, /^[A-Za-z][A-Za-z' -]*$/, `bad en: ${w.en}`);
      assert.ok(Array.isArray(w.ko) && w.ko.length >= 1 && w.ko.length <= 2, `ko: ${w.en}`);
      for (const k of w.ko) assert.ok(typeof k === 'string' && k.trim().length > 0, `ko empty: ${w.en}`);
      assert.ok(typeof w.ex === 'string' && w.ex.length > 0, `ex: ${w.en}`);
      const first = w.en.trim().toLowerCase().split(' ')[0];
      const re = new RegExp(`\\b${escapeRe(first)}\\b`);
      assert.ok(re.test(w.ex.toLowerCase()), `example lacks headword: ${w.en} / ${w.ex}`);
      assert.ok(typeof w.exKo === 'string' && w.exKo.length > 0, `exKo: ${w.en}`);
      assert.ok(POS.includes(w.pos), `pos: ${w.en}`);
      assert.equal(typeof w.emoji, 'string', `emoji: ${w.en}`);
      assert.equal(w.stage, st, `stage: ${w.en}`);
    }
  });

  test(`${st} at least 25% have emoji`, () => {
    const arr = load(st);
    const n = arr.filter((w) => w.emoji && w.emoji.length > 0).length;
    assert.ok(n / arr.length >= 0.25, `${st} emoji ${n}/${arr.length}`);
  });
}

test('no duplicate keys across stages', () => {
  const seen = new Map();
  for (const st of STAGES) {
    for (const w of load(st)) {
      const key = w.en.trim().toLowerCase();
      assert.ok(!seen.has(key), `duplicate: ${key} (${seen.get(key)} & ${st})`);
      seen.set(key, st);
    }
  }
});

test('total at least 2450 words', () => {
  const total = STAGES.reduce((s, st) => s + load(st).length, 0);
  assert.ok(total >= 2450, `total ${total}`);
});
