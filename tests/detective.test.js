import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeCase, pickCases, recordCases, detectiveLevel, detectiveRank, fits, HARD_KINDS, STORIES, CASE_KINDS } from '../js/core/detective.js';
import { seededRng } from '../js/core/choices.js';
import { createState, migrate } from '../js/core/store.js';

const SEEDS = 400;
const each = fn => { for (const level of [1, 2, 3]) for (let i = 0; i < SEEDS; i++) fn(makeCase(level, seededRng(i * 3 + level)), level); };

test('every case has exactly one culprit and needs every clue', () => each((c, level) => {
  const left = c.suspects.filter(s => c.clues.every(k => fits(k, s, c.suspects)));
  assert.deepEqual(left.map(s => s.name), [c.target.name]);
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
    const role = c.role.en;
    assert.ok([role, 'He', 'She', `The person next to ${role[0].toLowerCase()}${role.slice(1)}`].some(w => k.en.startsWith(w + ' ')) && k.en.endsWith('.'), k.en);
    assert.ok(k.ko.endsWith('.') && !k.en.includes('undefined') && !k.ko.includes('undefined'));
    if (known && c.clues[0] !== k) assert.ok(!k.en.includes(c.target.girl ? 'He ' : 'She '));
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
test('stories: at least six of every kind, all different, none about things suspects carry or wear', () => {
  for (const kind of Object.keys(CASE_KINDS)) assert.ok(STORIES.filter(x => x.kind === kind).length >= 6, kind);
  for (const f of ['en', 'ko', 'emoji']) assert.equal(new Set(STORIES.map(x => x[f])).size, STORIES.length, f);
  assert.ok(STORIES.every(x => CASE_KINDS[x.kind] && /^[A-Z].+!$/.test(x.en) && x.ko.endsWith('!') && x.emoji));
  assert.ok(STORIES.filter(x => x.kind === 'owner').every(x => !/book|bag|ball|umbrella|apple|bear|flower|hat|glasses|shirt/.test(x.en)));
});
test('a round mixes kinds, and stories come back only after the others of that kind', () => {
  const s = createState('2026-12-23'), rng = seededRng(5), last = new Map();
  for (let i = 0; i < 40; i++) {
    const r = pickCases(s, 4, rng, i % 2 === 1);
    assert.equal(new Set(r.map(c => c.role.name)).size, 4);
    for (const c of r) {
      const kind = STORIES.find(x => `case:${x.en}` === c.key).kind, before = last.get(kind) || [];
      assert.ok(!before.slice(-5).includes(c.key), c.key);
      last.set(kind, [...before, c.key]);
    }
    recordCases(s, r.map(c => ({ key: c.key, correct: true })), i % 2 === 1);
  }
  assert.ok(s.stats.detective.recent.length <= STORIES.length);
});
test('listening has its own difficulty but shares the rank', () => {
  const s = createState('2026-12-23');
  recordCases(s, Array.from({ length: 5 }, (_, i) => ({ key: 'k' + i, correct: true })), true);
  assert.deepEqual([detectiveLevel(s), detectiveLevel(s, true), detectiveRank(s).solved], [1, 2, 5]);
});
