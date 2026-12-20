import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TALK } from '../js/core/talk-data.js';
import { SITUATIONS, pickSituations, recordTalk } from '../js/core/talk.js';
import { bestAnswer } from '../js/core/speech.js';
import { sentenceTokens, seededRng } from '../js/core/choices.js';
import { createState, migrate } from '../js/core/store.js';

const find = part => SITUATIONS.find(s => s.ex.includes(part));
const says = (part, text) => bestAnswer([text], find(part).answers).ok;

test('eight functions, ten situations each, 3 to 8 words, nothing repeated', () => {
  assert.equal(TALK.length, 8);
  assert.ok(TALK.every(f => f.items.length === 10));
  assert.equal(new Set(SITUATIONS.map(s => s.key)).size, 80);
  assert.equal(new Set(SITUATIONS.map(s => s.ex)).size, 80);
  for (const s of SITUATIONS) {
    const n = sentenceTokens(s.ex).length;
    assert.ok(n >= 3 && n <= 8, s.ex);
    assert.ok(s.ask && s.ko[0] && s.hints.length && s.answers[0].ex === s.ex, s.ex);
  }
});
test('every accepted answer passes when said', () => {
  for (const s of SITUATIONS) for (const a of s.answers) assert.ok(bestAnswer([a.ex], s.answers).ok, a.ex);
});
test('sentences are built with the right shape', () => {
  assert.deepEqual(find('play soccer').answers.map(a => a.ex), ["Let's play soccer.", "Why don't we play soccer?", 'Shall we play soccer?', 'How about playing soccer?']);
  assert.equal(find('play the guitar').ex, 'Can you play the guitar?');
  assert.deepEqual(find('carry my bag').hints, ['carry', 'bag']);
  assert.equal(find('carry my bag').frame, 'Can you ~?');
});
test('other ways of saying it count, a missing or different function does not', () => {
  assert.ok(says('carry my bag', 'could you please carry my bag'));
  assert.ok(says('wear a coat', "you'd better wear a coat"));
  assert.ok(says('visit my grandmother', "I'm gonna visit my grandmother"));
  assert.ok(!says('carry my bag', 'carry my bag'));
  assert.ok(!says('carry my bag', 'I can carry my bag'));
  assert.ok(!says('swim well', "I can't swim well"));
  assert.ok(!says('wear a coat', 'you should not wear a coat'));
});
test('a round mixes six functions and comes back to missed ones more often', () => {
  const s = createState('2026-12-20');
  const r = pickSituations(s, 6, seededRng(1));
  assert.equal(new Set(r.map(x => x.fn)).size, 6);
  const count = st => { let n = 0; for (let i = 0; i < 300; i++) n += pickSituations(st, 6, seededRng(i)).some(x => x.fn === 'advise'); return n; };
  const before = count(s);
  recordTalk(s, SITUATIONS.filter(x => x.fn === 'advise').map(x => ({ key: x.key, correct: false })));
  assert.ok(count(s) > before + 20, `${before} -> ${count(s)}`);
});
test('within a function the missed and unseen situations come first', () => {
  const s = createState('2026-12-20'), ask = SITUATIONS.filter(x => x.fn === 'ask');
  recordTalk(s, ask.slice(1).map(x => ({ key: x.key, correct: true })));
  const picked = () => new Set(Array.from({ length: 40 }, (_, i) => pickSituations(s, 8, seededRng(i)).find(x => x.fn === 'ask').key));
  assert.deepEqual([...picked()], [ask[0].key]);
  recordTalk(s, [{ key: ask[0].key, correct: true }, { key: ask[3].key, correct: false }]);
  assert.deepEqual([...picked()], [ask[3].key]);
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(s))).stats.talk, s.stats.talk);
});
