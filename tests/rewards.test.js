import { test } from 'node:test';
import assert from 'node:assert/strict';
import { starsFor, xpFor, levelFromXp, applyRound, activeEvents, openChest } from '../js/core/rewards.js';
import { createState } from '../js/core/store.js';
import { getProgress } from '../js/core/progress.js';

const T = '2026-12-16'; // 수요일
const res = (ok, total, extra = {}) => ({ gameId: 'A', seconds: 60, answers: Array.from({ length: total }, (_, i) => ({ key: 'w' + i, correct: i < ok, kind: 'answer' })), ...extra });

test('stars thresholds', () => { assert.equal(starsFor(res(9, 10)), 3); assert.equal(starsFor(res(7, 10)), 2); assert.equal(starsFor(res(6, 10)), 1); });
test('hint answers count half', () => {
  const r = res(10, 10); r.answers.forEach(a => (a.hint = true));
  assert.equal(starsFor(r), 1);
});
test('stars ignore fav/confused entries', () => {
  const r = res(8, 8); r.answers.push({ key: 'x', correct: true, kind: 'fav' }, { key: 'y', correct: true, kind: 'confused' });
  assert.equal(starsFor(r), 3);
});
test('wednesday doubles xp', () => assert.equal(xpFor(res(8, 8), T), (16 + 10) * 2));
test('normal day xp', () => assert.equal(xpFor(res(3, 8), '2026-12-17'), 6 + 10));
test('levelFromXp', () => {
  assert.deepEqual(levelFromXp(0), { level: 1, into: 0, need: 50 });
  assert.deepEqual(levelFromXp(60), { level: 2, into: 10, need: 100 });
  assert.deepEqual(levelFromXp(150), { level: 3, into: 0, need: 150 });
});
test('applyRound updates day, stats and progress', () => {
  const s = createState(T);
  for (let i = 0; i < 8; i++) s.progress['w' + i] = { ...getProgress(s, 'w' + i), status: 'learning' };
  const out = applyRound(s, res(8, 8), '2026-12-17');
  const d = s.days['2026-12-17'];
  assert.equal(d.rounds, 1); assert.equal(d.seconds, 60); assert.equal(d.reviewKeys.length, 8); assert.equal(d.games.A, 1);
  assert.equal(d.correct, 8); assert.equal(d.total, 8);
  assert.equal(out.stars, 3); assert.equal(s.stats.stars, 3); assert.equal(out.xp, 26); assert.equal(s.stats.xp, 26);
  assert.equal(out.levelUp, false);
});
test('applyRound learn game counts new words', () => {
  const s = createState(T);
  applyRound(s, { ...res(8, 8), gameId: 'E' }, T);
  assert.equal(s.days[T].newKeys.length, 8);
});
test('applyRound triggers goal and level up', () => {
  const s = createState(T); s.settings.goal.newWords = 0; s.settings.goal.reviewWords = 2;
  for (let i = 0; i < 2; i++) s.progress['w' + i] = { ...getProgress(s, 'w' + i), status: 'learning' };
  const out = applyRound(s, res(2, 2), '2026-12-17');
  assert.equal(out.goal.justMet, true); assert.equal(out.levelUp, true); // 14 + 50 = 64xp
});
test('boss open on weekend', () => {
  const s = createState(T);
  assert.equal(activeEvents(s, '2026-12-19').bossOpen, true); assert.equal(activeEvents(s, T).bossOpen, false);
  assert.equal(activeEvents(s, T).doubleXp, true);
  s.stats.bossWins = ['2026-12-14']; assert.equal(activeEvents(s, '2026-12-19').bossBeaten, true);
});
test('chest ready and open', () => {
  const s = createState(T); s.stats.chests = [{ day: T, opened: false }];
  assert.equal(activeEvents(s, T).chestReady, true);
  assert.deepEqual(openChest(s), { stars: 30 }); assert.equal(s.stats.stars, 30);
  assert.equal(activeEvents(s, T).chestReady, false); assert.equal(openChest(s), null);
});
test('best time for B keeps lower', () => {
  const s = createState(T);
  assert.equal(applyRound(s, { ...res(6, 6), gameId: 'B', score: 30 }, T).newBest, true);
  assert.equal(applyRound(s, { ...res(6, 6), gameId: 'B', score: 40 }, T).newBest, false);
  assert.equal(applyRound(s, { ...res(6, 6), gameId: 'B', score: 20 }, T).newBest, true);
  assert.equal(s.stats.best.B, 20);
});
test('best score for G keeps higher', () => {
  const s = createState(T);
  applyRound(s, { ...res(3, 3), gameId: 'G', score: 100 }, T);
  assert.equal(applyRound(s, { ...res(3, 3), gameId: 'G', score: 50 }, T).newBest, false);
  assert.equal(s.stats.best.G, 100);
});
test('no score → no best', () => { const s = createState(T); assert.equal(applyRound(s, res(3, 3), T).newBest, false); assert.deepEqual(s.stats.best, {}); });
test('boss win records week and gives chest', () => {
  const s = createState(T);
  applyRound(s, { ...res(4, 4), gameId: 'I', bossWin: true }, '2026-12-19');
  assert.deepEqual(s.stats.bossWins, ['2026-12-14']); assert.equal(s.stats.chests.length, 1);
  assert.equal(activeEvents(s, '2026-12-20').bossBeaten, true);
});

test('fever answers count twice for XP, never more than the right answers', async () => {
  const { xpFor, feverBonus } = await import('../js/core/rewards.js');
  const answers = Array.from({ length: 8 }, (_, i) => ({ key: 'w' + i, correct: i !== 0, kind: 'answer' }));
  const plain = xpFor({ gameId: 'A', answers }, '2026-12-21');
  assert.equal(plain, 7 * 2 + 10);
  assert.equal(xpFor({ gameId: 'A', answers, feverHits: 3 }, '2026-12-21'), plain + 6);
  assert.equal(feverBonus({ gameId: 'A', answers, feverHits: 99 }), 7);
});
