import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStreak, pickParty, PARTIES } from '../js/core/cheer.js';

const milestones = (fast, n) => { const s = createStreak(fast); return Array.from({ length: n }, () => s.hit()).filter(r => r.milestone).map(r => r.streak); };

test('a streak is praised at 3, 5, 10 and then every 5', () => assert.deepEqual(milestones(false, 21), [3, 5, 10, 15, 20]));
test('fast games are praised only every 10, so the praise does not get in the way', () => assert.deepEqual(milestones(true, 21), [10, 20]));
test('a miss starts the streak over', () => {
  const s = createStreak();
  s.hit(); s.hit(); s.miss();
  assert.deepEqual(s.hit(), { streak: 1, milestone: false, fever: false, feverStart: false });
});
test('the party fits the stars and never repeats twice in a row', () => {
  for (const stars of [2, 3]) for (const last of PARTIES[stars]) for (const r of [0, .3, .6, .999]) {
    const p = pickParty(stars, () => r, last);
    assert.ok(PARTIES[stars].includes(p));
    assert.notEqual(p, last);
  }
});
test('one star still gets its own small party', () => assert.equal(pickParty(1, () => 0, PARTIES[1][0]), PARTIES[1][0]));

test('fever starts at the fifth answer in a row and stops on a miss', async () => {
  const { FEVER_AT } = await import('../js/core/cheer.js');
  const s = createStreak();
  const hits = Array.from({ length: 7 }, () => s.hit());
  assert.deepEqual(hits.map(r => r.fever), [false, false, false, false, true, true, true]);
  assert.deepEqual(hits.map(r => r.feverStart), [false, false, false, false, true, false, false]);
  assert.equal(FEVER_AT, 5);
  s.miss();
  assert.equal(s.hit().fever, false);
});
