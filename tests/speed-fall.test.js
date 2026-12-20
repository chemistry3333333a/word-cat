import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WAVES, FEVER, gapFor, planBlocks, clash, fillSlots, points } from '../js/games/fall-core.js';
import { seededRng } from '../js/core/choices.js';

const W = (en, ...ko) => ({ key: en, en, ko });
const words = ['apple', 'bus', 'cat', 'dog', 'egg', 'fish'].map(e => W(e, e + '뜻'));
const pool = words.concat(['gold', 'hat', 'ink', 'jam', 'kite'].map(e => W(e, e + '뜻')));

test('the plan covers every wave in order and never puts one word twice in three', () => {
  for (let seed = 1; seed < 30; seed++) {
    const p = planBlocks(words, seededRng(seed));
    assert.deepEqual(WAVES.map((w, i) => p.filter(b => b.wave === i).length), WAVES.map(w => w.count));
    assert.deepEqual(p.map(b => b.wave), p.map(b => b.wave).sort());
    for (let i = 2; i < p.length; i++) assert.equal(new Set(p.slice(i - 2, i + 1).map(b => b.word.key)).size, 3);
    assert.equal(new Set(p.map(b => b.word.key)).size, words.length); // 모든 단어가 나온다
  }
});
test('each wave has its promised special words, never as the first one', () => {
  const p = planBlocks(words, seededRng(3));
  WAVES.forEach((w, i) => {
    const mine = p.filter(b => b.wave === i);
    assert.deepEqual(mine.map(b => b.kind).filter(k => k !== 'plain').sort(), [...w.specials].sort());
    assert.equal(mine[0].kind, 'plain');
  });
});
test('tiny lists still make a full plan', () => {
  assert.equal(planBlocks(words.slice(0, 2), seededRng(1)).length, WAVES.reduce((n, w) => n + w.count, 0));
  assert.deepEqual(planBlocks([], seededRng(1)), []);
});
test('words that share a meaning clash', () => {
  assert.ok(clash(W('big', '큰'), W('large', '거대한', ' 큰 ')));
  assert.ok(!clash(W('big', '큰'), W('small', '작은')));
});
test('buttons hold every live answer once and no second right answer', () => {
  const twin = pool.concat(W('puppy', 'dog뜻'));
  for (let seed = 1; seed < 40; seed++) {
    const live = [words[3], words[0], words[1]];
    const s = fillSlots([null, null, null, null], live, twin, 'ko', seededRng(seed));
    assert.equal(new Set(s.map(x => x.label)).size, 4);
    live.forEach(w => assert.equal(s.filter(x => x.label === w.en).length, 1));
    assert.ok(!s.some(x => x.label === 'puppy'));
  }
});
test('a live answer keeps its button when another word arrives', () => {
  const a = fillSlots([null, null, null, null], [words[0]], pool, 'ko', seededRng(5));
  const at = a.findIndex(x => x.key === 'apple');
  const b = fillSlots(a, [words[0], words[1]], pool, 'ko', seededRng(6));
  assert.equal(b[at].key, 'apple'); assert.ok(b.some(x => x.key === 'bus'));
});
test('when English falls the buttons show meanings', () => {
  const s = fillSlots([null, null, null, null], [words[0]], pool, 'en', seededRng(1));
  assert.ok(s.some(x => x.label === 'apple뜻')); assert.ok(s.every(x => x.label.endsWith('뜻')));
});
test('score: combos add up, gold is triple and a 5 combo doubles', () => {
  assert.deepEqual([points(1), points(4), points(5), points(50)], [10, 13, 28, 40]);
  assert.equal(points(1, 'gold'), 30);
});
test('the next word comes sooner the longer the combo, down to a floor', () => {
  const w = WAVES[0];
  assert.equal(gapFor(w, 0), w.gap);
  assert.ok(gapFor(w, 3) < w.gap && gapFor(w, FEVER) < gapFor(w, 3));
  assert.equal(gapFor(w, 50), gapFor(w, 10));
  WAVES.forEach(x => assert.ok(gapFor(x, 50) >= .9));
});
