import { test } from 'node:test';
import assert from 'node:assert/strict';
import { backupDue } from '../js/core/stats.js';
import { createState } from '../js/core/store.js';

test('backupDue: 6 days after first use false, 7 true', () => {
  const s = createState('2026-12-01'); s.settings.backupEvery = 7; s.days['2026-12-03'] = { rounds: 1 };
  assert.equal(backupDue(s, '2026-12-07'), false); assert.equal(backupDue(s, '2026-12-08'), true);
});
test('backupDue: relative to last backup', () => {
  const s = createState('2026-11-01'); s.settings.lastBackupAt = '2026-12-10'; s.settings.backupEvery = 7; s.days['2026-12-12'] = { rounds: 1 };
  assert.equal(backupDue(s, '2026-12-16'), false); assert.equal(backupDue(s, '2026-12-17'), true);
});
import { dailySeries, accuracySeries, topWrongWords, gamePlayCounts } from '../js/core/stats.js';
import { buildBasicIndex } from '../js/core/words.js';

const T2 = '2026-12-16';
const withDays = () => {
  const s = createState('2026-12-01');
  s.days['2026-12-16'] = { newKeys: ['a', 'b'], reviewKeys: ['c'], rounds: 3, seconds: 125, xp: 10, correct: 8, total: 10, games: { A: 2, B: 1 }, goalMet: true };
  s.days['2026-12-14'] = { newKeys: [], reviewKeys: [], rounds: 1, seconds: 30, xp: 1, correct: 0, total: 0, games: { A: 1 }, goalMet: false };
  return s;
};
test('dailySeries length 14, oldest first, empty days zero', () => {
  const d = dailySeries(withDays(), T2);
  assert.equal(d.length, 14); assert.equal(d[0].date, '2026-12-03'); assert.equal(d[13].date, T2);
  assert.deepEqual(d[13], { date: T2, newCount: 2, reviewCount: 1, rounds: 3, minutes: 2, goalMet: true });
  assert.equal(d[12].rounds, 0);
});
test('accuracySeries null when no answers', () => {
  const a = accuracySeries(withDays(), T2, 3);
  assert.deepEqual(a.map(x => x.accuracy), [null, null, 0.8]);
});
test('topWrongWords sorted by wrong desc, excludes zero', () => {
  const s = withDays(); const idx = buildBasicIndex({ e5: [{ en: 'apple', ko: ['사과'] }, { en: 'sky', ko: ['하늘'] }, { en: 'sun', ko: ['해'] }] });
  s.progress = { apple: { wrong: 1, right: 2 }, sky: { wrong: 4, right: 0 }, sun: { wrong: 0, right: 5 } };
  assert.deepEqual(topWrongWords(s, idx, 20).map(x => [x.word.en, x.wrong]), [['sky', 4], ['apple', 1]]);
});
test('gamePlayCounts sums days', () => assert.deepEqual(gamePlayCounts(withDays()), { A: 3, B: 1 }));

test('backup every day by default, every 3 days, or off', async () => {
  const { backupPromptDue } = await import('../js/core/stats.js');
  const s = createState('2026-12-01');
  assert.equal(s.settings.backupEvery, 1);
  assert.equal(backupDue(s, '2026-12-02'), false); // 공부한 게 없으면 알리지 않는다
  s.days['2026-12-01'] = { rounds: 1 };
  assert.equal(backupDue(s, '2026-12-01'), false);
  assert.equal(backupDue(s, '2026-12-02'), true);
  // 공부한 날에만, 백업한 적 없으면 첫날부터
  delete s.days['2026-12-01'];
  assert.equal(backupPromptDue(s, '2026-12-01'), false);
  s.days['2026-12-01'] = { rounds: 1 };
  assert.equal(backupPromptDue(s, '2026-12-01'), true);
  s.settings.lastBackupAt = '2026-12-01';
  assert.equal(backupPromptDue(s, '2026-12-01'), false);
  s.days['2026-12-02'] = { rounds: 2 };
  assert.equal(backupPromptDue(s, '2026-12-02'), true);
  s.settings.backupSnoozed = '2026-12-02'; // 나중에
  assert.equal(backupPromptDue(s, '2026-12-02'), false);
  s.settings.backupEvery = 3; s.days['2026-12-03'] = { rounds: 1 };
  assert.equal(backupPromptDue(s, '2026-12-03'), false);
  s.days['2026-12-04'] = { rounds: 1 };
  assert.equal(backupPromptDue(s, '2026-12-04'), true);
  s.settings.backupEvery = 0;
  assert.equal(backupPromptDue(s, '2026-12-04'), false);
  assert.equal(backupDue(s, '2027-12-04'), false);
});

const { periodSummary, weekCompare, weakWords, playResults, sceneProgress } = await import('../js/core/stats.js');
const day = (o = {}) => ({ newKeys: [], reviewKeys: [], rounds: 1, seconds: 60, correct: 0, total: 0, games: {}, ...o });
test('weekCompare: last 7 days including today against the 7 before', () => {
  const s = createState('2026-12-01');
  s.days['2026-12-16'] = day({ newKeys: ['a', 'b'], seconds: 90, correct: 9, total: 10, scores: { A: { right: 9, total: 10 } } });
  s.days['2026-12-10'] = day({ newKeys: ['c'], seconds: 90 }); // 최근 7일의 첫날
  s.days['2026-12-09'] = day({ correct: 6, total: 10 });       // 그 전 7일의 마지막 날
  s.days['2026-12-03'] = day({ newKeys: ['d'], scores: { A: { right: 1, total: 1 } } }); // 그 전 7일의 첫날
  s.days['2026-12-02'] = day({ seconds: 6000 });
  s.progress = { a: { status: 'known', knownOn: '2026-12-16' }, b: { status: 'known', knownOn: '2026-12-10' }, c: { status: 'known', knownOn: '2026-12-09' }, d: { status: 'known' }, e: { status: 'learning', knownOn: '2026-12-15' } };
  const { now, prev, change } = weekCompare(s, T2);
  assert.deepEqual(now, { from: '2026-12-10', to: T2, days: 2, minutes: 3, newWords: 3, known: 3, knownFrom: null, accuracy: 0.9 });
  assert.equal(prev.from, '2026-12-03'); assert.equal(prev.minutes, 2);
  assert.deepEqual(change, { days: 0, minutes: 1, newWords: 2, known: 2, accuracy: 30 });
});
test('weekCompare: no study in the earlier week gives no change', () => {
  const s = withDays();
  assert.equal(weekCompare(s, T2).prev, null); assert.equal(weekCompare(s, T2).change, null);
  s.days['2026-12-08'] = day({ rounds: 0 }); // 켜 보기만 한 날
  assert.equal(weekCompare(s, T2).change, null);
});
test('missing data is null, not zero', () => {
  const s = withDays(); s.progress = { a: { status: 'known' } }; s.days['2026-12-08'] = day();
  assert.equal(periodSummary(s, T2).known, null);
  const { change } = weekCompare(s, T2);
  assert.equal(change.known, null); assert.equal(change.accuracy, null); assert.equal(change.days, 1);
  // 익힌 날을 최근 7일 중간부터 적기 시작했다: 센 숫자는 보여 주되 견주지 않는다
  s.progress.b = { status: 'known', knownOn: '2026-12-15' };
  assert.equal(periodSummary(s, T2).known, 1); assert.equal(periodSummary(s, T2).knownFrom, '2026-12-15');
  assert.equal(weekCompare(s, T2).change.known, null);
  const e = createState('2026-12-16');
  assert.equal(periodSummary(e, T2).accuracy, null); assert.equal(periodSummary(e, T2).days, 0);
});
test('weakWords: not mastered, wrong in the last 14 days, most wrong then most recent', () => {
  const s = withDays(), p = (status, wrong, lastWrongOn) => ({ status, wrong, right: 0, lastWrongOn });
  s.progress = { old: p('known', 9, T2), past: p('learning', 8, '2026-12-02'), edge: p('learning', 2, '2026-12-03'), late: p('learning', 2, T2), top: p('learning', 5, '2026-12-10'), never: p('learning', 0, null), nodate: { status: 'learning', wrong: 3 } };
  assert.deepEqual(weakWords(s, new Map(), T2).map(x => x.word.en), ['top', 'late', 'edge']);
  assert.equal(weakWords(s, new Map(), T2, 1).length, 1);
});
test('playResults: rounds and accuracy over 7 days, null without scores', () => {
  const s = createState('2026-12-01');
  s.days[T2] = day({ games: { T: 2, RS: 1, A: 5 }, scores: { T: { right: 9, total: 12 }, A: { right: 1, total: 40 } } });
  s.days['2026-12-12'] = day({ games: { RP: 1 }, scores: { RP: { right: 3, total: 4 } } });
  s.days['2026-12-09'] = day({ games: { DT: 4 }, scores: { DT: { right: 1, total: 4 } } });
  const [speak, rest, det] = playResults(s, T2);
  assert.equal(speak.rounds, 3); assert.equal(speak.accuracy, 0.75); assert.deepEqual(speak.games.map(g => g.id), ['T', 'RP']);
  assert.equal(rest.rounds, 1); assert.equal(rest.accuracy, null);
  assert.deepEqual(det, { id: 'detective', rounds: 0, accuracy: null, games: [] });
});
test('sceneProgress counts finished and started scenes', () => {
  assert.deepEqual(sceneProgress([{ total: 5, done: 5, tries: 6 }, { total: 5, done: 2, tries: 3 }, { total: 5, done: 0, tries: 0 }]), { done: 1, started: 1, total: 3 });
});
