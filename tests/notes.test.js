import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wrongNotes, wrongNoteCount } from '../js/core/notes.js';
import { MODAL } from '../js/core/modal.js';
import { PREP_SET, grammarNotesRound } from '../js/core/grammar-sets.js';
import { SITUATIONS, recordTalk } from '../js/core/talk.js';
import { createState } from '../js/core/store.js';
import { seededRng } from '../js/core/choices.js';

test('missed sentences land in the notebook and leave it once answered right', () => {
  const s = createState('2026-12-20');
  assert.equal(wrongNoteCount(s), 0);
  const [a, b] = MODAL.ITEMS, p = PREP_SET.ITEMS[5], t = SITUATIONS[0];
  MODAL.record(s, [{ key: a.key, correct: false }, { key: b.key, correct: true }]);
  PREP_SET.record(s, [{ key: p.key, correct: false }]);
  recordTalk(s, [{ key: t.key, correct: false }]);
  const notes = wrongNotes(s);
  assert.deepEqual(notes.map(g => [g.id, g.items.map(x => x.key)]), [['modal', [a.key]], ['prep', [p.key]], ['talk', [t.key]]]);
  assert.equal(wrongNoteCount(s), 3);
  // 다시 풀기 라운드는 틀린 문장만
  const r = grammarNotesRound('X', s, 8, seededRng(1));
  assert.deepEqual(r.map(q => q.key), [a.key]);
  assert.ok(r[0].options.includes(r[0].right));
  MODAL.record(s, [{ key: a.key, correct: true }]);
  assert.deepEqual(wrongNotes(s).map(g => g.id), ['prep', 'talk']);
  assert.deepEqual(grammarNotesRound('X', s, 8), []);
});
