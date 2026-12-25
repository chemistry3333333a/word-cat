import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MISSIONS, SLOTS, MISSION_STARS, bestRun, todayMissions, advanceMissions } from '../js/core/missions.js';
import { applyRound } from '../js/core/rewards.js';
import { createState, migrate } from '../js/core/store.js';
import { seededRng } from '../js/core/choices.js';

const T = '2026-12-17', NEXT = '2026-12-18';
const index = new Map(Array.from({ length: 40 }, (_, i) => [`w${i}`, { key: `w${i}`, en: `w${i}`, ko: ['뜻'], stage: 'e5' }]));
const set = (s, ...ids) => { s.days[T] = { missions: ids.map(id => ({ id, n: 0, done: false })) }; };
const play = (s, gameId, marks, today = T) => {
  const r = { gameId, seconds: 30, apart: true, answers: [...marks].map((c, i) => ({ key: `k${i}`, correct: c === 'o', kind: 'answer' })) };
  const out = applyRound(s, r, today, index);
  return advanceMissions(s, index, today, r, out.stars);
};

test('three missions, one per slot, stay the same all day and survive a reload', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const s = createState(T), a = todayMissions(s, index, T, { rng: seededRng(seed) });
    assert.deepEqual(a.list.map(m => m.slot), SLOTS);
    const b = todayMissions(migrate(JSON.parse(JSON.stringify(s))), index, T, { rng: seededRng(seed + 99) });
    assert.deepEqual(b.list.map(m => m.id), a.list.map(m => m.id));
  }
});

test('the next day brings different missions', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const s = createState(T), rng = seededRng(seed);
    const a = todayMissions(s, index, T, { rng }).list.map(m => m.id), b = todayMissions(s, index, NEXT, { rng }).list.map(m => m.id);
    assert.ok(!b.some(id => a.includes(id)), `${a} / ${b}`);
  }
});

test('only missions that can be done today: no voice, no learned words, no new words', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 200; seed++) for (const m of todayMissions(createState(T), new Map(), T, { rng: seededRng(seed), hasVoice: false }).list) seen.add(m.id);
  for (const id of ['g-listen', 'g-speed', 'g-spell', 'new', 'review']) assert.ok(!seen.has(id), id);
  assert.ok(seen.has('g-quiz') && seen.has('g-read'));
  assert.ok(!Object.keys(MISSIONS).includes('g-speak'));
});

test('finishing gives stars once each and a chest once for all three', () => {
  const s = createState(T); set(s, 'rounds', 'g-quiz', 'run');
  let r = play(s, 'X', 'oooxo');
  assert.deepEqual(r.finished.map(m => m.id), ['g-quiz']); assert.equal(r.chest, false);
  r = play(s, 'X', 'xoooooo');
  assert.deepEqual(r.finished.map(m => m.id), ['run']);
  const before = s.stats.stars;
  r = play(s, 'Y', 'x');
  assert.deepEqual(r.finished.map(m => m.id), ['rounds']); assert.equal(r.chest, true);
  assert.equal(s.stats.stars, before + 1 + MISSION_STARS);
  assert.equal(s.stats.chests.length, 1);
  r = play(s, 'X', 'oooooo');
  assert.deepEqual(r, { finished: [], chest: false }); assert.equal(s.stats.chests.length, 1);
  assert.equal(todayMissions(s, index, T).left, 0);
});

test('counting: different games, right answers, runs inside one round, stars', () => {
  assert.equal(bestRun([1, 1, 0, 1, 1, 1].map(c => ({ correct: !!c }))), 3);
  const s = createState(T); set(s, 'kinds', 'right', 'run');
  play(s, 'X', 'ooo'); play(s, 'X', 'ooo');
  assert.deepEqual(todayMissions(s, index, T).list.map(m => m.n), [1, 6, 3]);
  assert.deepEqual(play(s, 'Y', 'x').finished.map(m => m.id), ['kinds']);
  const t = createState(T); set(t, 'stars');
  play(t, 'X', 'ooxx'); assert.equal(todayMissions(t, index, T).list[0].n, 1);
  assert.equal(play(t, 'X', 'oooo').finished.length, 1);
});

test('learning cards do not count as a dare; grammar and verb maps have their own', () => {
  const s = createState(T); set(s, 'run', 'stars', 'verb', 'grammar');
  assert.equal(play(s, 'E', 'ooooooo').finished.length, 0);
  assert.deepEqual(play(s, 'VC', 'ooooooo').finished.map(m => m.id), ['verb']);
  assert.deepEqual(play(s, 'XB', 'x').finished.map(m => m.id), ['grammar']);
});

test('new and review words come from the day record', () => {
  const s = createState(T); set(s, 'new', 'review');
  const answers = Array.from({ length: 5 }, (_, i) => ({ key: `w${i}`, correct: true, kind: 'answer' }));
  const go = gameId => { const r = { gameId, seconds: 1, answers }; return advanceMissions(s, index, T, r, applyRound(s, r, T, index).stars).finished.map(m => m.id); };
  assert.deepEqual(go('E'), ['new']);
  assert.deepEqual(go('A'), ['review']);
});

test('an unknown mission from another version is skipped, not stuck', () => {
  const s = createState(T); set(s, 'gone', 'g-quiz');
  assert.equal(todayMissions(s, index, T).list.length, 1);
  assert.equal(play(s, 'X', 'o').chest, true);
});
