import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VERB_ZONES, VERBS, sForm, ingForm } from '../js/core/verb-data.js';

test('ten zones of ten different verbs', () => {
  assert.equal(VERB_ZONES.length, 10);
  VERB_ZONES.forEach(z => assert.equal(z.verbs.length, 10, z.title));
  assert.equal(new Set(VERBS.map(v => v.en)).size, 100);
});
test('s and ing forms follow the spelling rules', () => {
  assert.deepEqual(['study', 'play', 'watch', 'go', 'do', 'have', 'be', 'buy', 'teach'].map(sForm), ['studies', 'plays', 'watches', 'goes', 'does', 'has', 'is', 'buys', 'teaches']);
  assert.deepEqual(['make', 'see', 'run', 'study', 'be', 'freeze', 'eat', 'begin', 'fly'].map(ingForm), ['making', 'seeing', 'running', 'studying', 'being', 'freezing', 'eating', 'beginning', 'flying']);
});
test('every blank holds the form its kind asks for', () => {
  const field = { past: 'past', s: 's', b: 'en', p: 'pp' };
  for (const v of VERBS) {
    assert.ok(v.ko && v.past && v.pp, v.en);
    assert.equal(v.sentences[0].kind, 'past');
    for (const s of v.sentences) {
      assert.equal(s.answer, v[field[s.kind]], `${v.en} ${s.kind}`);
      assert.match(s.full, /^[A-Z].*[.!?"]$/); assert.ok(s.ko);
    }
  }
});
test('time words in the sentence give the tense away', () => {
  for (const v of VERBS) {
    assert.match(v.sentences[0].full, /yesterday|last |ago|this morning|when I was/, v.en);
    const o = v.sentences[1];
    if (o.kind === 'p') assert.match(o.full, /\b(have|has)\b/i, v.en);
    if (o.kind === 'b') assert.match(o.before, /\b(can|can't|may|should|to|don't|let's|please|will)\b/i, v.en);
  }
});
test('regular verbs in the first two zones end in -ed', () => {
  VERBS.slice(0, 20).forEach(v => { assert.match(v.past, /ed$/); assert.equal(v.past, v.pp); });
});
test('each pair group tests every verb and lists the right number of choices', () => {
  for (const { title, pair } of VERB_ZONES) {
    assert.equal(pair.items.length, 6, title);
    pair.items.forEach(i => { assert.equal(i.options.length, pair.verbs.length); assert.equal(new Set(i.options).size, i.options.length); });
  }
});
