import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lockLeft, pinFailed, pinPassed, MAX_FAILS, LOCK_MS } from '../js/core/pin-lock.js';

const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

test('five wrong PINs lock for 30 seconds, and the lock survives a reload', () => {
  const s = mem(), t = 1_000_000;
  for (let i = 1; i < MAX_FAILS; i++) assert.deepEqual(pinFailed(t, s), { fails: i, locked: false });
  assert.deepEqual(pinFailed(t, s), { fails: MAX_FAILS, locked: true });
  // 새로 고침 = 같은 저장소를 다시 읽음
  assert.equal(lockLeft(t + 1000, s), LOCK_MS - 1000);
  assert.equal(lockLeft(t + LOCK_MS, s), 0);
  assert.deepEqual(pinFailed(t + LOCK_MS, s), { fails: 1, locked: false });
});

test('a right PIN clears the count; broken or missing storage never throws', () => {
  const s = mem();
  pinFailed(0, s); pinFailed(0, s); pinPassed(s);
  assert.deepEqual(pinFailed(0, s), { fails: 1, locked: false });
  const broken = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); } };
  assert.equal(lockLeft(0, broken), 0);
  assert.deepEqual(pinFailed(0, broken), { fails: 1, locked: false });
  assert.equal(lockLeft(0, null), 0);
});
