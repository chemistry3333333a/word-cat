import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayProgress, currentStreak, markGoalIfMet, useShields, shieldSaved, SHIELD_MAX } from '../js/core/goals.js';
import { createState, migrate } from '../js/core/store.js';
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
  s.stats.shields = 0; s.stats.streak = 4; s.stats.lastGoalDay = '2026-12-14';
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

// 복습일이 된 단어가 먼저
import { applyAnswer, reviewPlan, remainingNewCap } from '../js/core/progress.js';
import { quickStartGame, reviewFirst, GAMES } from '../js/core/games.js';
import { seededRng } from '../js/core/choices.js';
const many = Array.from({ length: 120 }, (_, i) => 'w' + String.fromCharCode(97 + Math.floor(i / 26)) + String.fromCharCode(97 + (i % 26)));
const bigIdx = buildBasicIndex({ e5: many.map(en => ({ en, ko: [en + '뜻'], ex: `I see ${en} now.`, exKo: '해석', pos: 'noun', emoji: '🍎', stage: 'e5' })) });
const late = n => { const s = createState(T); many.slice(0, n).forEach(k => (s.progress[k] = { status: 'learning', right: 0, wrong: 0, confused: 0, lastSeen: '2026-12-10', learnedOn: '2026-12-10', lastWrongOn: null, skipped: false, box: 0, due: '2026-12-15' })); return s; };
const hit = (s, k, correct = true) => applyAnswer(s, { key: k, kind: 'answer', correct }, T);

test('a growing backlog cuts new words to a half, then a quarter, then none, and adds that much review', () => {
  const plan = n => { const p = reviewPlan(late(n), bigIdx, T); return [p.newWords, p.target, p.due, p.eased]; };
  assert.deepEqual([0, 20, 21, 40, 41, 100, 101].map(plan), [[20, 0, 0, false], [20, 20, 20, false], [10, 21, 21, true], [10, 30, 30, true], [5, 35, 35, true], [5, 35, 35, true], [0, 40, 40, true]]);
  assert.equal(remainingNewCap(late(50), T, bigIdx), 5);
  const off = late(100); off.settings.goal.reviewWords = 0;
  assert.deepEqual([reviewPlan(off, bigIdx, T).newWords, reviewPlan(off, bigIdx, T).target], [20, 0]);
});
test('words learned today cannot fill the review goal while older words are due', () => {
  const s = late(30), target = dayProgress(s, T, bigIdx).parts.map(p => p.target);
  many.slice(30, 40).forEach(k => { hit(s, k); hit(s, k); }); // 새로 배우고 바로 맞힘
  assert.deepEqual(dayProgress(s, T, bigIdx).parts.map(p => p.done), [10, 0]);
  many.slice(0, 30).forEach(k => hit(s, k));
  const p = dayProgress(s, T, bigIdx);
  assert.deepEqual([p.met, p.parts.map(x => x.target)], [true, target]); // 푸는 동안 목표가 흔들리지 않는다
});
test('wrong answers never leave the goal out of reach', () => {
  const s = late(25);
  many.slice(0, 25).forEach(k => hit(s, k, false));
  assert.equal(dayProgress(s, T, bigIdx).met, false);
  many.slice(25, 35).forEach(k => hit(s, k));
  many.slice(0, 35).forEach(k => hit(s, k));
  assert.equal(dayProgress(s, T, bigIdx).met, true);
});
test('quick start reviews due words before learning, but uses just-learned words first', () => {
  const s = late(20);
  assert.equal(reviewFirst(s, bigIdx, T), true);
  for (let i = 0; i < 10; i++) assert.notEqual(GAMES[quickStartGame(s, bigIdx, T, seededRng(i))].group, 'learn');
  ensureDay(s, T).lastGame = 'E';
  assert.equal(reviewFirst(s, bigIdx, T), false);
  s.days[T].lastGame = 'A';
  many.slice(0, 20).forEach(k => hit(s, k));
  assert.equal(GAMES[quickStartGame(s, bigIdx, T, seededRng(1))].group, 'learn');
});
test('a shield covers a missed day by itself and the streak goes on', () => {
  const s = createState(T); Object.assign(s.stats, { streak: 9, lastGoalDay: '2026-12-14', shields: 1 });
  assert.equal(currentStreak(s, T), 9);
  assert.equal(useShields(s, T), 1); assert.equal(useShields(s, T), 0);
  assert.deepEqual([s.stats.shields, currentStreak(s, T), shieldSaved(s, T)], [0, 9, true]);
  fill(s, T); markGoalIfMet(s, T);
  assert.equal(s.stats.streak, 10);
  // 다음 날 또 빠지면 보호권이 없어 새로 시작
  assert.equal(currentStreak(s, '2026-12-18'), 0);
});
test('shields are kept when they are not enough, and nothing is spent on the same or next day', () => {
  const s = createState(T); Object.assign(s.stats, { streak: 9, lastGoalDay: '2026-12-12', shields: 2 });
  assert.equal(useShields(s, T), 0); assert.deepEqual([s.stats.shields, currentStreak(s, T)], [2, 0]);
  s.stats.lastGoalDay = '2026-12-15'; assert.equal(useShields(s, T), 0);
  s.stats.lastGoalDay = '2026-12-13'; assert.equal(useShields(s, T), 2); assert.equal(currentStreak(s, T), 9);
  s.stats.lastGoalDay = '2026-12-20'; assert.equal(useShields(s, T), 0); // 기기 날짜를 되돌린 경우
  const fresh = createState(T); assert.deepEqual([useShields(fresh, T), fresh.stats.shields], [0, 1]);
});
test('meeting the goal after a gap uses shields even if home was never opened; two days in a row work one by one', () => {
  const s = createState(T); Object.assign(s.stats, { streak: 5, lastGoalDay: '2026-12-14', shields: 2 });
  useShields(s, T); assert.equal(s.stats.shields, 1);
  fill(s, '2026-12-17'); markGoalIfMet(s, '2026-12-17');
  assert.deepEqual([s.stats.shields, s.stats.streak], [0, 6]);
});
test('every seventh day gives a shield up to the limit; old saves start with one', () => {
  const s = createState(T); Object.assign(s.stats, { streak: 6, lastGoalDay: '2026-12-15', shields: 1 }); fill(s, T);
  assert.equal(markGoalIfMet(s, T).shield, true); assert.equal(s.stats.shields, SHIELD_MAX);
  s.stats.streak = 13; fill(s, '2026-12-17'); const r = markGoalIfMet(s, '2026-12-17');
  assert.deepEqual([r.chest, r.shield, s.stats.shields], [true, false, SHIELD_MAX]);
  const old = JSON.parse(JSON.stringify(createState(T))); delete old.stats.shields; delete old.stats.shieldedTo;
  assert.equal(migrate(old).stats.shields, 1);
});
