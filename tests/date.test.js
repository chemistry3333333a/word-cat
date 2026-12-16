import { test } from 'node:test';
import assert from 'node:assert/strict';
import { todayKey, addDays, isWeekend, dayOfWeek, weekKey } from '../js/core/date.js';

test('todayKey pads', () => assert.equal(todayKey(new Date(2026, 0, 5, 23, 59)), '2026-01-05'));
test('addDays crosses month', () => assert.equal(addDays('2026-01-31', 1), '2026-02-01'));
test('addDays negative crosses year', () => assert.equal(addDays('2026-01-01', -1), '2025-12-31'));
test('isWeekend', () => { assert.ok(isWeekend('2026-12-19')); assert.ok(isWeekend('2026-12-20')); assert.ok(!isWeekend('2026-12-16')); });
test('dayOfWeek wednesday', () => assert.equal(dayOfWeek('2026-12-16'), 3));
test('weekKey is monday', () => { assert.equal(weekKey('2026-12-20'), '2026-12-14'); assert.equal(weekKey('2026-12-14'), '2026-12-14'); });
