import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildMap, pickNodeGame, buildNodeRound } from '../js/core/map.js';
import { createState } from '../js/core/store.js';
import { buildBasicIndex, addWordsToList } from '../js/core/words.js';
import { ensureDay } from '../js/core/progress.js';
import { seededRng } from '../js/core/choices.js';

const T = '2026-12-20';
const name = (p, i) => p + String.fromCharCode(97 + Math.floor(i / 26)) + String.fromCharCode(97 + (i % 26));
const W = en => ({ en, ko: [en + '뜻'], ex: `I see the ${en} now.`, exKo: en + ' 해석', pos: 'noun', emoji: '🍎' });
const e5 = Array.from({ length: 125 }, (_, i) => name('x', i)), e6 = Array.from({ length: 20 }, (_, i) => name('y', i));
const idx = buildBasicIndex({ e5: e5.map(W), e6: e6.map(W) });
const set = (s, keys, p = {}) => keys.forEach(k => (s.progress[k] = { status: 'learning', right: 0, wrong: 0, confused: 0, lastSeen: T, skipped: false, ...p }));

test('map: 10 words per node, 10 nodes per zone, stages never share a node', () => {
  const m = buildMap(createState(T), idx);
  assert.deepEqual(m.zones.map(z => [z.section, z.nodes.length]), [['초5', 10], ['초5', 3], ['초6', 2]]);
  assert.deepEqual(m.zones.map(z => [z.index, z.no]), [[0, 0], [1, 1], [0, 2]]); // no = 풍경 차례(학년이 바뀌어도 이어진다)
  assert.equal(m.nodes.length, 15);
  assert.equal(m.nodes[12].words.length, 5);
  assert.equal(m.nodes[13].words[0].key, e6[0]);
  assert.deepEqual(m.zones.map(z => !!z.stops.at(-1).final), [false, true, true]);
});
test('map: first unfinished node is current, later ones locked', () => {
  const s = createState(T); set(s, e5.slice(0, 14));
  const m = buildMap(s, idx);
  assert.deepEqual(m.nodes.slice(0, 3).map(n => n.status), ['done', 'cur', 'lock']);
  assert.equal(m.current, 1); assert.equal(m.nodes[1].learned, 4); assert.equal(m.zones[0].done, 1);
});
test('map: stars grow with mastered words and do not drop after a mistake', () => {
  const s = createState(T); set(s, e5.slice(0, 10));
  const stars = () => buildMap(s, idx).nodes[0].stars;
  assert.equal(stars(), 1);
  set(s, e5.slice(0, 5), { right: 3 }); assert.equal(stars(), 2);
  set(s, e5.slice(0, 9), { status: 'known', right: 3 }); assert.equal(stars(), 3);
  Object.assign(s.progress[e5[0]], { status: 'learning', wrong: 4 }); assert.equal(stars(), 3);
});
test('map: everything finished or empty list', () => {
  const s = createState(T); set(s, [...e5, ...e6]);
  assert.equal(buildMap(s, idx).current, -1);
  s.settings.activeListId = 'fav';
  assert.deepEqual(buildMap(s, idx).zones, []);
});
test('map: parent list becomes its own map', () => {
  const s = createState(T); s.lists.mine = { id: 'mine', name: '학원 단어', keys: [] };
  addWordsToList(s, 'mine', ['dog', 'cat', 'sun'].map(en => ({ en, ko: ['뜻'] })), idx); s.settings.activeListId = 'mine';
  const m = buildMap(s, idx);
  assert.equal(m.zones[0].section, '학원 단어'); assert.equal(m.nodes[0].total, 3);
});
test('node round: learning uses only new words of that node, even past the daily cap', () => {
  const s = createState(T); set(s, e5.slice(0, 4)); ensureDay(s, T).newKeys = Array(20).fill('x');
  const node = buildMap(s, idx).nodes[0];
  assert.equal(pickNodeGame(node, s, 'learn'), 'E'); assert.equal(pickNodeGame(node, s, 'skip'), 'Z');
  assert.deepEqual(buildNodeRound('E', node, s, idx, T).words.map(w => w.key), e5.slice(4, 10));
});
test('node round: review picks a playable game with words of that node only', () => {
  const s = createState(T); set(s, e5.slice(0, 10));
  const node = buildMap(s, idx).nodes[0], keys = new Set(e5.slice(0, 10));
  for (let i = 1; i < 60; i++) {
    const id = pickNodeGame(node, s, 'review', { hasVoice: false, rng: seededRng(i) });
    assert.ok(!['E', 'K', 'Z', 'I', 'O', 'P', 'Q'].includes(id), id);
    const r = buildNodeRound(id, node, s, idx, T, seededRng(i));
    assert.ok(r.words.length >= 4 && r.words.every(w => keys.has(w.key)), id);
  }
});
test('node round: tiny finished node falls back to flash cards; locked and finished-learn give null', () => {
  const s = createState(T); s.lists.m = { id: 'm', name: 'm', keys: e5.slice(0, 12) }; s.settings.activeListId = 'm';
  assert.equal(pickNodeGame(buildMap(s, idx).nodes[1], s, 'learn'), null);
  set(s, e5.slice(0, 12));
  const tiny = buildMap(s, idx).nodes[1];
  assert.equal(pickNodeGame(tiny, s, 'review'), 'E');
  assert.equal(buildNodeRound('E', tiny, s, idx, T).words.length, 2);
  assert.equal(pickNodeGame(tiny, s, 'learn'), null);
  assert.equal(pickNodeGame(undefined, s, 'learn'), null);
});

test('map topics: every name is attached to the first word of a real basic node', async () => {
  const { readFileSync } = await import('node:fs');
  const { TOPIC_KEYS, nodeLabel } = await import('../js/core/map-topics.js');
  const { ICONS } = await import('../js/ui/map-art.js');
  const real = buildBasicIndex(Object.fromEntries(['e5', 'e6', 'm1', 'm2', 'm3'].map(s => [s, JSON.parse(readFileSync(`data/words-${s}.json`))])));
  const m = buildMap(createState(T), real);
  assert.equal(m.zones.length, 25);
  const firsts = new Set(m.nodes.map(n => n.words[0].key));
  assert.deepEqual(TOPIC_KEYS.filter(k => !firsts.has(k)), []);
  for (const n of m.nodes) assert.ok(ICONS[nodeLabel(n).icon], nodeLabel(n).icon);
  assert.equal(nodeLabel(m.nodes[100]).title, 'activity, advice');
  // 중3은 칸마다 주제가 있다
  const m3 = m.nodes.filter(n => n.words[0].stage === 'm3');
  assert.equal(m3.length, 50);
  assert.ok(m3.every(n => TOPIC_KEYS.includes(n.words[0].key)));
});
