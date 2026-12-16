import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getProgress, applyAnswer, reviewScore, pickNewWords, pickReviewWords, ensureDay } from '../js/core/progress.js';
import { createState } from '../js/core/store.js';
import { buildBasicIndex } from '../js/core/words.js';

const T = '2026-12-16';
const W = (en, stage) => ({ en, ko: [en + '뜻'], ex: `I like ${en}.`, exKo: '해석', pos: 'noun', emoji: '', stage });
const enList = Array.from({ length: 30 }, (_, i) => 'w' + String(i).padStart(2, '0'));
const idx = buildBasicIndex({ e5: enList.map(e => W(e, 'e5')) });
const fresh = () => createState(T);
const learn = { isLearnGame: true }, play = { isLearnGame: false };
const rng0 = () => 0;

test('getProgress creates new entry', () => { const s = fresh(); assert.equal(getProgress(s, 'w00').status, 'new'); assert.ok(s.progress.w00); });
test('known on unseen word in learn game skips newCap', () => {
  const s = fresh();
  const r = applyAnswer(s, { key: 'w00', correct: true, kind: 'known' }, T, learn);
  assert.equal(getProgress(s, 'w00').status, 'known'); assert.equal(getProgress(s, 'w00').skipped, true);
  assert.equal(r.countedNew, false); assert.deepEqual(s.days[T].newKeys, []);
});
test('known on already-seen new word counts as learned', () => {
  const s = fresh(); applyAnswer(s, { key: 'w00', correct: true, kind: 'confused' }, T, learn);
  const r = applyAnswer(s, { key: 'w00', correct: true, kind: 'known' }, T, learn);
  assert.equal(getProgress(s, 'w00').status, 'learning'); assert.equal(r.countedNew, true);
});
test('learn answer moves new→learning and counts new', () => {
  const s = fresh();
  const r = applyAnswer(s, { key: 'w00', correct: true, kind: 'answer' }, T, learn);
  assert.equal(getProgress(s, 'w00').status, 'learning'); assert.equal(getProgress(s, 'w00').learnedOn, T);
  assert.equal(r.countedNew, true); assert.deepEqual(s.days[T].newKeys, ['w00']);
});
test('confused increments without changing status', () => {
  const s = fresh(); applyAnswer(s, { key: 'w00', correct: true, kind: 'confused' }, T, learn);
  assert.equal(getProgress(s, 'w00').confused, 1); assert.equal(getProgress(s, 'w00').status, 'new');
});
test('3 net correct → known; wrong demotes known→learning', () => {
  const s = fresh(); s.progress.w00 = { ...getProgress(s, 'w00'), status: 'learning' };
  for (let i = 0; i < 3; i++) applyAnswer(s, { key: 'w00', correct: true, kind: 'answer' }, T, play);
  assert.equal(getProgress(s, 'w00').status, 'known');
  applyAnswer(s, { key: 'w00', correct: false, kind: 'answer' }, T, play);
  assert.equal(getProgress(s, 'w00').status, 'learning'); assert.equal(getProgress(s, 'w00').wrong, 1);
});
test('wrong answer sets lastWrongOn', () => {
  const s = fresh(); s.progress.w00 = { ...getProgress(s, 'w00'), status: 'learning' };
  applyAnswer(s, { key: 'w00', correct: false, kind: 'answer' }, T, play);
  assert.equal(getProgress(s, 'w00').lastWrongOn, T);
});
test('review counted once per key per day, only when correct', () => {
  const s = fresh(); s.progress.w00 = { ...getProgress(s, 'w00'), status: 'learning' };
  assert.equal(applyAnswer(s, { key: 'w00', correct: false, kind: 'answer' }, T, play).countedReview, false);
  assert.equal(applyAnswer(s, { key: 'w00', correct: true, kind: 'answer' }, T, play).countedReview, true);
  assert.equal(applyAnswer(s, { key: 'w00', correct: true, kind: 'answer' }, T, play).countedReview, false);
  assert.deepEqual(s.days[T].reviewKeys, ['w00']);
});
test('new word in normal game (skipLearn list) becomes learning and counts new', () => {
  const s = fresh(); const r = applyAnswer(s, { key: 'w00', correct: true, kind: 'answer' }, T, play);
  assert.equal(getProgress(s, 'w00').status, 'learning'); assert.equal(r.countedNew, true);
});
test('fav adds once', () => {
  const s = fresh();
  applyAnswer(s, { key: 'w00', correct: true, kind: 'fav' }, T, learn); applyAnswer(s, { key: 'w00', correct: true, kind: 'fav' }, T, learn);
  assert.deepEqual(s.lists.fav.keys, ['w00']);
});
test('reviewScore weights wrong over age', () => {
  assert.ok(reviewScore({ wrong: 2, confused: 0, lastSeen: T, skipped: false }, T) > reviewScore({ wrong: 0, confused: 0, lastSeen: '2026-12-06', skipped: false }, T));
  assert.equal(reviewScore({ wrong: 0, confused: 0, lastSeen: '2026-01-01', skipped: false }, T), 7);
});
test('pickNewWords respects newCap', () => {
  const s = fresh(); ensureDay(s, T).newKeys = Array(18).fill('x');
  assert.deepEqual(pickNewWords(s, idx, 20, T).map(w => w.key), ['w00', 'w01']);
});
test('pickNewWords skips non-new words', () => {
  const s = fresh(); s.progress.w00 = { ...getProgress(s, 'w00'), status: 'known' };
  assert.equal(pickNewWords(s, idx, 1, T)[0].key, 'w01');
});
test('pickReviewWords orders by wrong count', () => {
  const s = fresh();
  for (const [k, wrong] of [['w01', 0], ['w02', 5], ['w03', 2]]) s.progress[k] = { ...getProgress(s, k), status: 'learning', wrong, lastSeen: T };
  assert.deepEqual(pickReviewWords(s, idx, 3, T, { rng: rng0 }).map(w => w.key), ['w02', 'w03', 'w01']);
});
test('pickReviewWords excludeKeys', () => {
  const s = fresh(); s.progress.w01 = { ...getProgress(s, 'w01'), status: 'learning' };
  assert.equal(pickReviewWords(s, idx, 3, T, { excludeKeys: ['w01'] }).length, 0);
});
test('reviewScope list limits to active list', () => {
  const s = fresh();
  s.lists.a = { id: 'a', name: 'A', skipLearn: false, keys: ['w05'] }; s.settings.activeListId = 'a'; s.settings.reviewScope = 'list';
  for (const k of ['w01', 'w05']) s.progress[k] = { ...getProgress(s, k), status: 'learning' };
  assert.deepEqual(pickReviewWords(s, idx, 5, T).map(w => w.key), ['w05']);
  s.settings.reviewScope = 'mix';
  assert.equal(pickReviewWords(s, idx, 5, T).length, 2);
});
test('skipLearn list offers new words to review', () => {
  const s = fresh();
  s.lists.a = { id: 'a', name: 'A', skipLearn: true, keys: ['w05', 'w06'] }; s.settings.activeListId = 'a';
  assert.deepEqual(pickReviewWords(s, idx, 5, T).map(w => w.key).sort(), ['w05', 'w06']);
});
