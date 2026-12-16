import { test } from 'node:test';
import assert from 'node:assert/strict';
import { backupDue } from '../js/core/stats.js';
import { createState } from '../js/core/store.js';

test('backupDue: 6 days after first use false, 7 true', () => {
  const s = createState('2026-12-01');
  assert.equal(backupDue(s, '2026-12-07'), false); assert.equal(backupDue(s, '2026-12-08'), true);
});
test('backupDue: relative to last backup', () => {
  const s = createState('2026-11-01'); s.settings.lastBackupAt = '2026-12-10';
  assert.equal(backupDue(s, '2026-12-16'), false); assert.equal(backupDue(s, '2026-12-17'), true);
});
