import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, loadState, saveState, migrate, serializeBackup, parseBackup } from '../js/core/store.js';

const memStorage = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
const T = '2026-12-16';

test('createState defaults', () => {
  const s = createState(T);
  assert.equal(s.version, 1);
  assert.deepEqual(s.settings.goal, { mode: 'words', newWords: 20, reviewWords: 20, minutes: 15, rounds: 5, newCap: 20 });
  assert.equal(s.settings.activeListId, 'basic');
  assert.equal(s.settings.reviewScope, 'mix');
  assert.equal(s.settings.basicStartStage, 'e5');
  assert.ok(s.lists.fav.skipLearn);
  assert.deepEqual(s.lists.fav.keys, []);
  assert.equal(s.profile.createdAt, T);
  assert.equal(s.profile.character, null);
});
test('save/load roundtrip', () => {
  const mem = memStorage(); const s = createState(T); s.stats.xp = 7; s.profile.name = '민수';
  saveState(s, mem);
  const l = loadState(mem, T);
  assert.equal(l.stats.xp, 7); assert.equal(l.profile.name, '민수');
});
test('loadState empty returns fresh state', () => assert.equal(loadState(memStorage(), T).stats.xp, 0));
test('loadState with garbage returns fresh state', () => {
  const mem = memStorage(); mem.setItem('eng-word-state', '{oops');
  assert.equal(loadState(mem, T).version, 1);
});
test('migrate fills missing nested fields', () => assert.equal(migrate({ version: 1, settings: {} }).settings.goal.newCap, 20));
test('migrate keeps raw arrays and values', () => {
  const m = migrate({ version: 1, lists: { fav: { keys: ['apple'] } }, settings: { goal: { newWords: 5 } } });
  assert.deepEqual(m.lists.fav.keys, ['apple']); assert.equal(m.settings.goal.newWords, 5); assert.equal(m.settings.goal.reviewWords, 20);
  assert.equal(m.lists.basic.builtin, true);
});
test('parseBackup rejects non-backup json', () => assert.equal(parseBackup('{"a":1}').ok, false));
test('parseBackup rejects broken text', () => assert.equal(parseBackup('not json').ok, false));
test('parseBackup error has message', () => assert.equal(typeof parseBackup('[]').error, 'string'));
test('backup roundtrip', () => {
  const s = createState(T); s.stats.xp = 42;
  const r = parseBackup(serializeBackup(s));
  assert.equal(r.ok, true); assert.equal(r.state.stats.xp, 42);
});
test('final review M4: migrate rejects wrong-typed values', () => {
  const m = migrate({ version: 1, settings: { goal: null, pin: '1234' }, lists: [], stats: { xp: 'x', chests: {} } });
  assert.equal(m.settings.goal.newWords, 20); assert.equal(m.settings.pin, '1234');
  assert.equal(m.lists.basic.builtin, true); assert.equal(m.stats.xp, 0); assert.deepEqual(m.stats.chests, []);
});
test('final review M4: migrate fills missing progress fields', () => {
  const m = migrate({ version: 1, progress: { apple: { status: 'learning' } } });
  assert.equal(m.progress.apple.wrong, 0); assert.equal(m.progress.apple.confused, 0);
});
test('auto speak: on by default, kept on migrate of old state', () => {
  assert.equal(createState('2026-12-16').settings.autoSpeak, true);
  assert.equal(migrate({ version: 1, settings: { pin: '1' } }).settings.autoSpeak, true);
  assert.equal(migrate({ version: 1, settings: { autoSpeak: false } }).settings.autoSpeak, false);
});

test('saveState reports a full or blocked storage instead of throwing', () => {
  const full = { getItem: () => null, setItem: () => { throw new Error('QuotaExceededError'); } };
  assert.equal(saveState(createState(T), full), false);
  assert.equal(saveState(createState(T), null), false);
  const mem = memStorage();
  assert.equal(saveState(createState(T), mem), true);
  const blocked = { getItem: () => { throw new Error('SecurityError'); } };
  assert.equal(loadState(blocked, T).stats.xp, 0);
});
