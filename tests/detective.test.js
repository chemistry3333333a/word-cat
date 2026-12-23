import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeCase, pickCases, recordCases, detectiveLevel, detectiveRank, fits, HARD_KINDS } from '../js/core/detective.js';
import { seededRng } from '../js/core/choices.js';
import { createState, migrate } from '../js/core/store.js';

const SEEDS = 400;
const each = fn => { for (const level of [1, 2, 3]) for (let i = 0; i < SEEDS; i++) fn(makeCase(level, seededRng(i * 3 + level)), level); };

test('every case has exactly one culprit and needs every clue', () => each((c, level) => {
  const left = c.suspects.filter(s => c.clues.every(k => fits(k, s, c.suspects)));
  assert.deepEqual(left.map(s => s.name), [c.thief.name]);
  for (const skip of c.clues) assert.ok(c.suspects.filter(s => c.clues.every(k => k === skip || fits(k, s, c.suspects))).length > 1, `${level}: ${skip.en}`);
  assert.ok(c.clues.length >= 2 && c.clues.length <= 4);
}));
test('cases grow: more suspects and at least one clue of the new kind', () => each((c, level) => {
  assert.equal(c.suspects.length, level + 3);
  if (level > 1) assert.ok(c.clues.some(k => HARD_KINDS[level].includes(k.kind)), c.clues.map(k => k.kind).join());
  if (level < 3) assert.ok(c.clues.every(k => !HARD_KINDS[3].includes(k.kind)));
}));
test('suspects can be told apart: names, and heights with no ties', () => each(c => {
  for (const f of ['name', 'height']) assert.equal(new Set(c.suspects.map(s => s[f])).size, c.suspects.length);
}));
test('he and she only appear after a clue said which it is', () => each(c => {
  let known = false;
  for (const k of c.clues) {
    if (/\b(He|She)\b/.test(k.en)) assert.ok(known, c.clues.map(x => x.en).join(' '));
    if (k.kind === 'gender') known = true;
    assert.match(k.en, /^(The thief|He|She|The person next to the thief) .+\.$/);
    assert.ok(k.ko.endsWith('.') && !k.en.includes('undefined') && !k.ko.includes('undefined'));
    if (known && c.clues[0] !== k) assert.ok(!k.en.includes(c.thief.girl ? 'He ' : 'She '));
  }
}));
test('all clue kinds show up and read as natural sentences', () => {
  const seen = new Map();
  each(c => c.clues.forEach(k => seen.set(k.kind, k.en)));
  for (const kind of ['gender', 'shirt', 'hat', 'hatColor', 'glasses', 'hold', 'long', 'hair', ...HARD_KINDS[2], ...HARD_KINDS[3]]) assert.ok(seen.has(kind), kind);
});
test('clean solves raise the level, misses lower it', () => {
  const s = createState('2026-12-22');
  assert.equal(detectiveLevel(s), 1);
  const solve = (n, extra = {}) => recordCases(s, Array.from({ length: n }, () => ({ key: 'x', correct: true, ...extra })));
  solve(4); assert.equal(detectiveLevel(s), 2);
  recordCases(s, [{ key: 'x', correct: false }]); assert.equal(detectiveLevel(s), 1);
  solve(1, { hint: true }); assert.equal(detectiveLevel(s), 1);
  solve(10); assert.equal(detectiveLevel(s), 3);
  assert.equal(s.stats.detective.solved, 15);
  assert.notEqual(detectiveRank(s).name, detectiveRank(createState('2026-12-22')).name);
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(s))).stats.detective, s.stats.detective);
});
test('a round never repeats a story and can be listed on the result screen', () => {
  const r = pickCases(createState('2026-12-22'), 4, seededRng(2));
  assert.equal(r.length, 4);
  assert.equal(new Set(r.map(c => c.key)).size, 4);
  assert.ok(r.every(c => c.en && c.ko.length === 1 && c.key.startsWith('case:')));
});
