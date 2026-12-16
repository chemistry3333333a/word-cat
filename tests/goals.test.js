import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayProgress, currentStreak, markGoalIfMet } from '../js/core/goals.js';
import { createState } from '../js/core/store.js';
import { ensureDay } from '../js/core/progress.js';

const T = '2026-12-16';
const fill = (s, day, n = 20, r = 20) => { const d = ensureDay(s, day); d.newKeys = Array.from({ length: n }, (_, i) => 'n' + i); d.reviewKeys = Array.from({ length: r }, (_, i) => 'r' + i); };

test('words goal met only when both parts done', () => {
  const s = createState(T); fill(s, T, 20, 19);
  let p = dayProgress(s, T);
  assert.equal(p.met, false); assert.deepEqual(p.parts.map(x => [x.label, x.done, x.target]), [['새 단어', 20, 20], ['복습', 19, 20]]);
  fill(s, T, 20, 20); assert.equal(dayProgress(s, T).met, true);
});
test('ratio averages parts, capped at 1', () => { const s = createState(T); fill(s, T, 30, 10); assert.equal(dayProgress(s, T).ratio, 0.75); });
test('target 0 part counts as met', () => { const s = createState(T); s.settings.goal.newWords = 0; fill(s, T, 0, 20); assert.equal(dayProgress(s, T).met, true); });
test('minutes mode', () => { const s = createState(T); s.settings.goal.mode = 'minutes'; ensureDay(s, T).seconds = 15 * 60; const p = dayProgress(s, T); assert.equal(p.met, true); assert.equal(p.parts[0].label, '시간'); });
test('rounds mode', () => { const s = createState(T); s.settings.goal.mode = 'rounds'; ensureDay(s, T).rounds = 4; assert.equal(dayProgress(s, T).met, false); });
test('empty day progress', () => assert.equal(dayProgress(createState(T), T).ratio, 0));
test('streak continues from yesterday, resets after gap', () => {
  const s = createState(T);
  s.stats.streak = 4; s.stats.lastGoalDay = '2026-12-14';
  assert.equal(currentStreak(s, T), 0);
  s.stats.lastGoalDay = '2026-12-15'; assert.equal(currentStreak(s, T), 4);
  fill(s, T); assert.equal(markGoalIfMet(s, T).justMet, true);
  assert.equal(s.stats.streak, 5); assert.equal(currentStreak(s, T), 5);
});
test('streak restarts at 1 after gap', () => {
  const s = createState(T); s.stats.streak = 9; s.stats.lastGoalDay = '2026-12-10'; fill(s, T); markGoalIfMet(s, T);
  assert.equal(s.stats.streak, 1);
});
test('markGoalIfMet only once per day and gives 50xp', () => {
  const s = createState(T); fill(s, T);
  assert.equal(markGoalIfMet(s, T).justMet, true); assert.equal(markGoalIfMet(s, T).justMet, false);
  assert.equal(s.stats.streak, 1); assert.equal(s.stats.xp, 50); assert.equal(s.days[T].goalMet, true);
});
test('not met → nothing', () => { const s = createState(T); assert.deepEqual(markGoalIfMet(s, T), { justMet: false, chest: false }); });
test('7th day gives chest', () => {
  const s = createState(T); s.stats.streak = 6; s.stats.lastGoalDay = '2026-12-15'; fill(s, T);
  assert.equal(markGoalIfMet(s, T).chest, true); assert.deepEqual(s.stats.chests, [{ day: T, opened: false }]);
});

import { buildBasicIndex } from '../js/core/words.js';
const smallIdx = buildBasicIndex({ e5: ['aa', 'bb', 'cc', 'dd', 'ee'].map(en => ({ en, ko: [en], ex: '', exKo: '', pos: 'noun', emoji: '', stage: 'e5' })) });
test('final review I2: small list caps targets so goal is reachable', () => {
  const s = createState(T);
  let p = dayProgress(s, T, smallIdx);
  assert.deepEqual(p.parts.map(x => x.target), [5, 0]);
  const d = ensureDay(s, T); d.newKeys = ['aa', 'bb', 'cc', 'dd', 'ee'];
  for (const k of d.newKeys) s.progress[k] = { status: 'learning', right: 0, wrong: 0, confused: 0, lastSeen: T };
  p = dayProgress(s, T, smallIdx);
  assert.deepEqual(p.parts.map(x => x.target), [5, 5]); assert.equal(p.met, false);
  d.reviewKeys = ['aa', 'bb', 'cc', 'dd', 'ee'];
  assert.equal(dayProgress(s, T, smallIdx).met, true);
});
test('final review I2: newCap below newWords caps new target', () => {
  const s = createState(T); s.settings.goal.newCap = 10;
  assert.equal(dayProgress(s, T).parts[0].target, 10);
});
