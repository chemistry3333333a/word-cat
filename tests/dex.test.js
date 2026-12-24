import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDex, claimGold, hasCard, cardsIn, newCards, GOLD_STARS } from '../js/core/dex.js';
import { applyRound } from '../js/core/rewards.js';
import { createState, migrate } from '../js/core/store.js';
import { buildBasicIndex } from '../js/core/words.js';
import { applyAnswer, markKnown } from '../js/core/progress.js';

const T = '2026-12-24';
const names = Array.from({ length: 25 }, (_, i) => 'w' + String.fromCharCode(97 + i));
const idx = buildBasicIndex({ e5: names.map(en => ({ en, ko: [en], ex: '', exKo: '', pos: 'noun', emoji: '' })) });
const right = (s, key, n = 1) => { for (let i = 0; i < n; i++) applyAnswer(s, { key, kind: 'answer', correct: true }, T); };

test('a word becomes a card after three right answers and stays one after mistakes', () => {
  const s = createState(T);
  right(s, 'wa', 3); assert.equal(hasCard(s.progress.wa), false); // 첫 번은 배운 것으로 친다
  right(s, 'wa'); assert.equal(hasCard(s.progress.wa), true);
  for (let i = 0; i < 5; i++) applyAnswer(s, { key: 'wa', kind: 'answer', correct: false }, T);
  assert.equal(hasCard(s.progress.wa), true);
});
test('a skipped word needs one check first', () => {
  const s = createState(T); markKnown(s, 'wb', T);
  assert.equal(hasCard(s.progress.wb), false); right(s, 'wb'); assert.equal(hasCard(s.progress.wb), true);
});
test('packs of ten: closest one is suggested, a full one turns gold once for stars', () => {
  const s = createState(T);
  names.slice(0, 9).forEach(k => right(s, k, 4)); right(s, 'wk', 4);
  let d = buildDex(s, idx);
  assert.deepEqual([d.got, d.total, d.next.id, d.next.got, d.ready.length, d.books[0].packs.length], [10, 25, 'e5:0', 9, 0, 3]);
  assert.equal(claimGold(s, d.next), false);
  right(s, 'wj', 4); d = buildDex(s, idx);
  assert.deepEqual(d.ready.map(p => p.id), ['e5:0']);
  assert.equal(claimGold(s, d.ready[0]), true); assert.equal(claimGold(s, d.ready[0]), false);
  assert.equal(s.stats.stars, GOLD_STARS);
  const again = buildDex(migrate(JSON.parse(JSON.stringify(s))), idx);
  assert.equal(again.books[0].packs[0].gold, true); assert.equal(again.ready.length, 0);
});
test('a short last pack never turns gold', () => {
  const s = createState(T); names.slice(20).forEach(k => right(s, k, 4));
  assert.equal(buildDex(s, idx).ready.length, 0);
});
test('words added by parents get their own book, and a round reports its new cards', () => {
  const s = createState(T); s.customWords.zebra = { key: 'zebra', en: 'zebra', ko: ['얼룩말'] };
  assert.deepEqual(buildDex(s, idx).books.map(b => b.id).at(-1), 'mine');
  names.slice(0, 9).forEach(k => right(s, k, 4)); right(s, 'wj', 3);
  const answers = [{ key: 'wj', kind: 'answer', correct: true }, { key: 'wa', kind: 'answer', correct: true }], keys = answers.map(a => a.key);
  const before = cardsIn(s, keys);
  applyRound(s, { gameId: 'A', answers, seconds: 5 }, T, idx);
  const r = newCards(s, idx, keys, before);
  assert.deepEqual([r.words.map(w => w.en), r.packs.map(p => p.id)], [['wj'], ['e5:0']]);
});
