import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../js/core/store.js';
import { applyRound } from '../js/core/rewards.js';
import { seededRng } from '../js/core/choices.js';
import { VERBS, VERB_ZONES } from '../js/core/verb-data.js';
import { VERB_GAMES, LEVELS, buildVerbMap, findVerbLevel, buildVerbRound, finishVerbLevel, skipVerbLevel, openVerbChest, recordVerbs, isRight } from '../js/core/verb-map.js';

const fresh = () => createState('2026-12-21');
const pass = (st, zone, upto = LEVELS.length) => LEVELS.slice(0, upto).forEach(l => finishVerbLevel(st, zone, l.key, { stars: 3, win: true }));

test('a new map opens only the first level', () => {
  const m = buildVerbMap(fresh());
  assert.equal(m.zones.length, 10);
  assert.deepEqual(m.zones[0].levels.map(l => l.status), ['cur', ...Array(LEVELS.length - 1).fill('lock')]);
  assert.ok(m.zones[1].levels.every(l => l.status === 'lock'));
  assert.equal(m.current.key, LEVELS[0].key);
});
test('cards need one star, quizzes two, the boss a win', () => {
  const st = fresh();
  assert.ok(finishVerbLevel(st, 0, 'c1', { stars: 1 }).first);
  assert.ok(!finishVerbLevel(st, 0, 'm1', { stars: 1 }).cleared);
  assert.equal(findVerbLevel(buildVerbMap(st), 0, 'm1').status, 'cur');
  assert.ok(finishVerbLevel(st, 0, 'm1', { stars: 2 }).cleared);
  pass(st, 0, LEVELS.length - 1);
  assert.ok(!finishVerbLevel(st, 0, 'boss', { stars: 3, win: false }).cleared);
  const r = finishVerbLevel(st, 0, 'boss', { stars: 2, win: true });
  assert.ok(r.first && r.zoneUp);
  assert.equal(buildVerbMap(st).zone, 1);
});
test('a worse replay keeps the best stars', () => {
  const st = fresh();
  finishVerbLevel(st, 0, 'c1', { stars: 3 });
  finishVerbLevel(st, 0, 'c1', { stars: 1 });
  assert.equal(findVerbLevel(buildVerbMap(st), 0, 'c1').stars, 3);
});
test('only the current level can be skipped, and never the boss', () => {
  const st = fresh();
  assert.ok(!skipVerbLevel(st, 0, 'm1'));
  assert.ok(skipVerbLevel(st, 0, 'c1'));
  assert.equal(buildVerbMap(st).current.key, 'm1');
  pass(st, 0, LEVELS.length - 1);
  assert.equal(buildVerbMap(st).current.key, 'boss');
  assert.ok(!skipVerbLevel(st, 0, 'boss'));
});
test('the chest opens once, after the levels before it', () => {
  const st = fresh(); st.profile.character = 'cat';
  assert.equal(openVerbChest(st, 0), null);
  pass(st, 0, 6);
  assert.ok(openVerbChest(st, 0, seededRng(1)));
  assert.equal(openVerbChest(st, 0), null);
});
test('the last boss finishes the map', () => {
  const st = fresh();
  for (let z = 0; z < 10; z++) pass(st, z);
  const m = buildVerbMap(st);
  assert.ok(m.finished); assert.equal(m.current, null); assert.equal(m.zone, 9);
});
test('every question in every level has one right answer among distinct choices', () => {
  const st = fresh();
  for (let zone = 0; zone < 10; zone++) for (const l of LEVELS) for (let seed = 1; seed < 8; seed++) {
    const r = buildVerbRound(st, zone, l.key, seededRng(seed));
    assert.ok(VERB_GAMES[r.gameId]);
    if (r.gameId === 'VC') { assert.equal(r.verbs.length, 5); continue; }
    assert.ok(r.questions.length >= 6, l.key);
    for (const q of r.questions) {
      const where = `${zone} ${l.key} ${q.key} ${q.options}`;
      assert.ok(q.options.length >= 2, where);
      assert.equal(new Set(q.options).size, q.options.length, where);
      assert.equal(q.options.filter(o => isRight(q, o)).length, 1, where);
      assert.ok(q.note && q.say, where);
    }
  }
});
test('forms rounds ask past then past participle of each verb, with over-regular traps', () => {
  const r = buildVerbRound(fresh(), 2, 'f1', seededRng(1));
  assert.equal(r.questions.length, 10);
  const go = r.questions.filter(q => q.key === 'go');
  assert.deepEqual(go.map(q => q.answer), ['went', 'gone']);
  assert.deepEqual(go.map(q => q.forms), [['go', null, null], ['go', 'went', null]]);
  assert.ok(go[0].options.includes('goed'));
});
test('meaning choices never hold a verb that means nearly the same', () => {
  for (let seed = 1; seed < 60; seed++) for (const q of buildVerbRound(fresh(), 2, 'm2', seededRng(seed)).questions) {
    if (q.key === 'say') assert.ok(!['말해 주다', '(언어를) 말하다', 'tell', 'speak'].some(x => q.options.includes(x)));
  }
});
test('the boss brings back the verbs missed most', () => {
  const st = fresh();
  recordVerbs(st, [{ key: 'get', correct: false }, { key: 'get', correct: false }, { key: 'be', correct: true }]);
  assert.deepEqual(st.stats.verbs.get, { right: 0, wrong: 2 });
  for (let seed = 1; seed < 10; seed++) assert.ok(buildVerbRound(st, 2, 'boss', seededRng(seed)).questions.filter(q => q.key === 'get').length >= 1);
});
test('a verb round gives XP and counts the round but leaves the word list alone', () => {
  const st = fresh();
  const o = applyRound(st, { gameId: 'VF', apart: true, answers: [{ key: 'go', correct: true, kind: 'answer' }], seconds: 30 }, '2026-12-21');
  assert.ok(o.xp > 0); assert.equal(o.stars, 3);
  assert.deepEqual(st.progress, {});
  assert.equal(st.days['2026-12-21'].rounds, 1);
  assert.equal(st.days['2026-12-21'].newKeys.length, 0);
});
test('zones and verbs line up', () => assert.ok(VERBS.every(v => VERB_ZONES[v.zone].verbs.includes(v))));
test('wrong choices are slips children really make', () => {
  const seen = new Set();
  for (let z = 0; z < 10; z++) for (const k of ['f1', 'f2', 's1', 's2']) for (let s = 1; s < 5; s++) buildVerbRound(fresh(), z, k, seededRng(s)).questions.forEach(q => q.options.forEach(o => seen.add(o)));
  for (const w of ['losed', 'cutted', 'hurted', 'stoped', 'studyed', 'runned']) assert.ok(seen.has(w), w);
  for (const w of seen) assert.doesNotMatch(w, /(os|om|iv|ak|ik|od|id|ot)eed$/, w);
});
test('the past of read is spoken "red"', () => {
  const q = buildVerbRound(fresh(), 3, 'f2', seededRng(1)).questions.filter(x => x.key === 'read');
  assert.deepEqual(q.map(x => x.say), ['red', 'read, red, red']);
});
