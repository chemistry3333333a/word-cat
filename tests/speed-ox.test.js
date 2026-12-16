import { test } from 'node:test';
import assert from 'node:assert/strict';
import { oxScorer, oxSession } from '../js/games/speed-ox.js';
import { seededRng } from '../js/core/choices.js';

test('oxScorer: +1 per correct, bonus +1 from combo 5', () => {
  const s = oxScorer();
  const hits = [];
  for (let i = 0; i < 6; i++) hits.push(s.answer(true));
  assert.equal(s.correct, 6);
  assert.equal(s.combo, 6);
  assert.equal(s.score, 4 * 1 + 2 * 2); // 4개 + (5번째, 6번째 각 2점)
  assert.deepEqual(hits.map(h => h.comboHit), [false, false, false, false, true, false]);
});

test('oxScorer: wrong resets combo and gives nothing', () => {
  const s = oxScorer();
  s.answer(true); s.answer(true);
  const r = s.answer(false);
  assert.equal(r.combo, 0);
  assert.equal(r.gained, 0);
  assert.equal(s.score, 2);
  s.answer(true);
  assert.equal(s.combo, 1);
  assert.equal(s.score, 3);
});

test('oxSession: records only the first judgment per word', () => {
  const w = (key, ko) => ({ key, en: key, ko: [ko] });
  const words = [w('a', '가'), w('b', '나')];
  const pool = [...words, w('c', '다'), w('d', '라')];
  const answers = [];
  const rec = { answer: (key, correct) => answers.push({ key, correct }) };
  const sess = oxSession({ words, pool }, { rng: seededRng(3) }, rec);
  for (let i = 0; i < 10; i++) sess.record(sess.next(), i % 2 === 1);
  assert.deepEqual(answers, [{ key: 'a', correct: false }, { key: 'b', correct: true }]);
});
