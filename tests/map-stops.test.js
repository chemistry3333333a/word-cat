import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildMap, pickNodeGame } from '../js/core/map.js';
import { findStop, stopGroup, pickStopGame, buildStopRound, finishStop, openMapChest } from '../js/core/map-stops.js';
import { createState, migrate } from '../js/core/store.js';
import { buildBasicIndex } from '../js/core/words.js';
import { GAMES } from '../js/core/games.js';
import { seededRng } from '../js/core/choices.js';

const T = '2026-12-20';
const name = (p, i) => p + String.fromCharCode(97 + Math.floor(i / 26)) + String.fromCharCode(97 + (i % 26));
const W = en => ({ en, ko: [en + '뜻'], ex: `I see the ${en} now.`, exKo: en + ' 해석', pos: 'noun', emoji: '🍎' });
const e5 = Array.from({ length: 125 }, (_, i) => name('x', i));
const idx = buildBasicIndex({ e5: e5.map(W) });
const set = (s, keys, p = {}) => keys.forEach(k => (s.progress[k] = { status: 'learning', right: 0, wrong: 0, confused: 0, lastSeen: T, skipped: false, ...p }));
const fresh = n => { const s = createState(T); s.profile.character = 'cat'; set(s, e5.slice(0, n)); return s; };
const stops = s => buildMap(s, idx).zones[0].stops;

test('stops: a full zone has games after 2, 4, 7, a chest after 5 and a boss at the end', () => {
  const z = buildMap(fresh(0), idx).zones[0];
  assert.deepEqual(z.stops.map(x => [x.type, x.after]), [['game', 2], ['game', 4], ['chest', 5], ['game', 7], ['boss', 10]]);
  assert.equal(z.slots.length, 15);
  assert.deepEqual(z.slots.slice(0, 4).map(x => x.type || 'node'), ['node', 'node', 'game', 'node']);
});
test('stops: short last zone ends with the final boss; tiny list has no stops', () => {
  const s = fresh(0), m = buildMap(s, idx);
  assert.deepEqual(m.zones[1].stops.map(x => [x.type, x.after]), [['game', 2], ['boss', 3]]);
  assert.deepEqual(m.zones.map(z => !!z.stops.at(-1).final), [false, true]);
  s.lists.tiny = { id: 'tiny', name: 't', keys: e5.slice(0, 3) }; s.settings.activeListId = 'tiny';
  assert.deepEqual(buildMap(s, idx).zones[0].stops, []);
});
test('stops: they open when the word nodes before them are finished and never block words', () => {
  assert.deepEqual(stops(fresh(19)).map(x => x.status), Array(5).fill('lock'));
  assert.deepEqual(stops(fresh(50)).map(x => x.status), ['open', 'open', 'open', 'lock', 'lock']);
  const m = buildMap(fresh(50), idx);
  assert.equal(m.current, 5); assert.equal(m.nodes[5].status, 'cur');
});
test('stops: game uses only words of the nodes since the previous game', () => {
  const s = fresh(50), st = stops(s)[1];
  assert.deepEqual(st.words.map(w => w.key), e5.slice(20, 40));
  const id = pickStopGame(st, s, { rng: seededRng(3) });
  assert.equal(GAMES[id].group, st.group);
  const keys = new Set(e5.slice(20, 40));
  assert.ok(buildStopRound(id, st, s, idx, T, seededRng(3)).words.every(w => keys.has(w.key)));
});
test('stops: games rotate and listening falls back when there is no voice', () => {
  const s = fresh(100), games = stops(s).filter(x => x.type === 'game');
  assert.equal(new Set(games.map(x => x.group)).size, 3);
  const listen = games.find(x => x.group === 'listen');
  assert.equal(stopGroup(listen, { hasVoice: true }), 'listen');
  assert.notEqual(stopGroup(listen, { hasVoice: false }), 'listen');
  assert.ok(!GAMES[pickStopGame(listen, s, { hasVoice: false })].voice);
});
test('stops: locked stop gives no game', () => assert.equal(pickStopGame(stops(fresh(0))[0], fresh(0)), null));
test('stops: boss takes the zone words missed most, at most 12', () => {
  const s = fresh(100); set(s, e5.slice(60, 65), { wrong: 4 });
  const boss = stops(s).at(-1);
  assert.equal(pickStopGame(boss, s), 'I');
  const r = buildStopRound('I', boss, s, idx, T, seededRng(1)), got = r.words.map(w => w.key);
  assert.equal(got.length, 12); assert.equal(r.timeLimit, 90);
  assert.ok(e5.slice(60, 65).every(k => got.includes(k)));
});
test('stops: finishing keeps the best stars; a lost boss stays open', () => {
  const s = fresh(100), [g] = stops(s), boss = stops(s).at(-1);
  finishStop(s, g, { stars: 3 }); finishStop(s, g, { stars: 1 });
  assert.equal(finishStop(s, boss, { stars: 2, win: false }), false);
  assert.deepEqual([stops(s)[0].status, stops(s)[0].stars, stops(s).at(-1).status], ['done', 3, 'open']);
  assert.equal(finishStop(s, boss, { stars: 2, win: true }), true);
  assert.equal(finishStop(s, boss, { stars: 3, win: true }), false); // 두 번째 승리는 새 완료가 아님
  assert.equal(buildMap(s, idx).zones[0].cleared, true);
});
test('stops: chest gives an unlocked item or stars, once', () => {
  const s = fresh(50), chest = stops(s)[2];
  const r = openMapChest(s, chest, () => 0.1);
  assert.equal(r.item.character, 'cat'); assert.equal(r.item.unlockLevel, 1); assert.deepEqual(s.avatar.owned.cat, [r.item.id]);
  assert.equal(openMapChest(s, stops(s)[2], () => 0.1), null);
  const s2 = fresh(50);
  assert.deepEqual(openMapChest(s2, stops(s2)[2], () => 0.99), { stars: 50 }); assert.equal(s2.stats.stars, 50);
  const s3 = fresh(10);
  assert.equal(openMapChest(s3, stops(s3)[2], () => 0), null);
});
test('stops: records survive a reload and can be found by key', () => {
  const s = fresh(50), g = stops(s)[0]; finishStop(s, g, { stars: 2 });
  const back = migrate(JSON.parse(JSON.stringify(s)));
  assert.equal(findStop(buildMap(back, idx), g.key).stars, 2);
  assert.equal(findStop(buildMap(back, idx), 'nope'), null);
});
test('the word map never picks games that bring their own questions', () => {
  const words = Array.from({ length: 12 }, (_, i) => ({ key: 'w' + i, en: 'word' + String.fromCharCode(97 + i), ko: ['뜻' + i], ex: `I see the word${String.fromCharCode(97 + i)} now.`, exKo: '해석', pos: 'noun', emoji: '🍎' }));
  const state = { progress: Object.fromEntries(words.map(w => [w.key, { status: 'learning' }])) };
  for (let i = 0; i < 300; i++) {
    const rng = () => (i % 100) / 100;
    assert.ok(!GAMES[pickNodeGame({ status: 'cur', words }, state, 'review', { rng })].apart);
    for (const group of ['quiz', 'speed', 'spell', 'listen', 'build']) assert.ok(!GAMES[pickStopGame({ status: 'cur', type: 'game', group, words }, state, { rng })].apart, group);
  }
});
