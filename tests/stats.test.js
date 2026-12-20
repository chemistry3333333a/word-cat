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
