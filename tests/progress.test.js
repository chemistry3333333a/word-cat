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
test('reviewScore: words due for review come first, then wrong over age', () => {
  const later = '2099-01-01';
  assert.ok(reviewScore({ status: 'learning', wrong: 2, confused: 0, lastSeen: T, due: later, skipped: false }, T) > reviewScore({ status: 'learning', wrong: 0, confused: 0, lastSeen: '2026-12-06', due: later, skipped: false }, T));
  assert.equal(reviewScore({ status: 'learning', wrong: 0, confused: 0, lastSeen: '2026-01-01', due: later, skipped: false }, T), 7);
  assert.ok(reviewScore({ status: 'learning', wrong: 0, confused: 0, lastSeen: '2026-12-10', due: T, skipped: false }, T) > reviewScore({ status: 'learning', wrong: 9, confused: 0, lastSeen: T, due: later, skipped: false }, T));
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

test('spaced repetition: learned → 1 day, right on the due day → 3, 7, 14, 30; wrong → back to 1', async () => {
  const { isDue, dueOf, dueSummary } = await import('../js/core/progress.js');
  const { addDays } = await import('../js/core/date.js');
  const s = fresh();
  const ans = (d, correct) => applyAnswer(s, { key: 'w00', correct, kind: 'answer' }, d);
  ans(T, true);
  const p = s.progress.w00;
  assert.deepEqual([p.box, p.due], [0, addDays(T, 1)]);
  assert.ok(!isDue(p, T));
  ans(T, true); // 복습일 전에 맞혀도 그대로
  assert.equal(p.due, addDays(T, 1));
  let day = addDays(T, 1);
  for (const gap of [3, 7, 14, 30, 30]) { assert.ok(isDue(p, day)); ans(day, true); assert.equal(p.due, addDays(day, gap)); day = p.due; }
  ans(day, false);
  assert.deepEqual([p.box, p.due], [0, addDays(day, 1)]);
  // 예전 기록: 마지막으로 본 다음 날
  assert.equal(dueOf({ status: 'learning', lastSeen: T }), addDays(T, 1));
  assert.equal(dueOf({ status: 'new', lastSeen: null }), null);
  // 홈 카드: 오늘 볼 단어와 다음 복습 날
  s.settings.activeListId = 'basic';
  applyAnswer(s, { key: 'w01', correct: true, kind: 'answer' }, T);
  const sum = dueSummary(s, idx, addDays(T, 1));
  assert.deepEqual(sum.due.map(w => w.key), ['w01']);
  assert.equal(sum.next, addDays(day, 1));
});

test('due words come first in a review round', () => {
  const s = fresh();
  for (const k of ['w00', 'w01', 'w02']) applyAnswer(s, { key: k, correct: true, kind: 'answer' }, T);
  s.progress.w01.wrong = 5; s.progress.w01.due = '2099-01-01';
  s.progress.w02.due = T;
  s.progress.w00.due = '2099-01-01';
  assert.equal(pickReviewWords(s, idx, 3, T)[0].key, 'w02');
});

const at = async () => ({ ...(await import('../js/core/progress.js')), ...(await import('../js/core/date.js')) });
// 복습일마다 gameId로 맞힌다. 반환: 그때그때의 간격 번호
const climb = (s, addDays, gameId, times, day = T, extra = {}) => {
  const boxes = [];
  for (let i = 0; i < times; i++) { day = s.progress.w00.due; applyAnswer(s, { key: 'w00', correct: true, kind: 'answer', ...extra }, day, { gameId }); boxes.push(s.progress.w00.box); }
  return boxes;
};
const start = () => { const s = fresh(); applyAnswer(s, { key: 'w00', correct: true, kind: 'answer' }, T, learn); return s; };

test('O/X stops at 3 days, choosing at 7 days, and neither makes a word known', async () => {
  const { addDays, needsRecall } = await at();
  for (const [g, want] of [['D', [1, 1, 1, 1]], ['J', [1, 1, 1, 1]], ['A', [1, 2, 2, 2]], ['I', [1, 2, 2, 2]]]) {
    const s = start();
    assert.deepEqual(climb(s, addDays, g, 4), want, g);
    assert.equal(s.progress.w00.status, 'learning', g);
    assert.equal(needsRecall(s.progress.w00), want[3] === 2, g);
  }
});
test('recalling the word once opens the long gaps; a hint does not count; a mistake closes them again', async () => {
  const { addDays } = await at();
  const s = start(), p = s.progress.w00;
  assert.deepEqual(climb(s, addDays, 'F', 3, T, { hint: true }), [1, 2, 2]);
  assert.equal(p.status, 'learning');
  assert.deepEqual(climb(s, addDays, 'C', 1), [3]);
  assert.equal(p.status, 'known'); assert.equal(p.knownOn, p.lastSeen);
  assert.deepEqual(climb(s, addDays, 'A', 2), [4, 4]);
  assert.deepEqual(climb(s, addDays, 'D', 1), [4]); // O/X가 벌어진 간격을 줄이지는 않는다
  applyAnswer(s, { key: 'w00', correct: false, kind: 'answer' }, p.due, { gameId: 'D' });
  assert.deepEqual([p.status, p.box, p.strong], ['learning', 0, false]);
});
test('words already known in an older save stay known and keep their gap', async () => {
  const { addDays } = await at();
  const s = fresh(); s.progress.w00 = { ...getProgress(s, 'w00'), status: 'known', right: 5, box: 3, due: T, lastSeen: '2026-12-02' };
  assert.deepEqual(climb(s, addDays, 'A', 1), [3]);
  assert.equal(s.progress.w00.status, 'known');
});
