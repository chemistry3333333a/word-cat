import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCENES } from '../js/core/scene-data.js';
import { TURNS, expand, turnsOf, sceneList, nextScene, recordScene, dueLines } from '../js/core/scenes.js';
import { bestPhrase } from '../js/core/speech.js';
import { createState, migrate } from '../js/core/store.js';
import { seededRng } from '../js/core/choices.js';
import { wrongNotes } from '../js/core/notes.js';
import { addDays } from '../js/core/date.js';

const T = '2026-12-25';
const turn = key => TURNS.find(t => t.key === `scene:${key}`);
const says = (key, ...texts) => bestPhrase(texts, turn(key).answers).ok;

test('forty-five scenes of five turns, all complete', () => {
  assert.equal(SCENES.length, 45); assert.equal(TURNS.length, 225);
  for (const f of ['id', 'name', 'emoji', 'face']) assert.equal(new Set(SCENES.map(s => s[f])).size, 45, f);
  for (const t of TURNS) {
    assert.ok(t.theirs && t.theirsKo && t.say && t.hints.length && t.answers.length >= 2 && t.answers.length <= 300, t.key);
    assert.ok(t.also.length >= 1, t.key);
    for (const a of t.answers) assert.ok(/^[A-Z]/.test(a) && /[.?!]$/.test(a) && !/[()|@]| {2}| [.,?!]/.test(a) && !/ (An?|The|Some|Please) /.test(a), a);
    assert.ok(!t.answers.some(a => t.answers[0] !== a && t.also.includes(t.answers[0])), t.key);
  }
  assert.ok(turnsOf('food').at(-1).end);
});
test('patterns open into every combination', () => {
  assert.deepEqual(expand('(Can|May) I go(| home)?'), ['Can I go?', 'Can I go home?', 'May I go?', 'May I go home?']);
});
test('every accepted answer passes when said', () => {
  for (const t of TURNS) for (const a of t.answers) assert.ok(bestPhrase([a.replace(/[.,!?]/g, '').toLowerCase()], t.answers).ok, a);
});
test('many ways of saying the same thing count', () => {
  for (const s of ["i'd like a hamburger", 'i would like a burger please', 'can i have a burger', 'could i get a hamburger please', 'a burger please', 'hi can i have one burger please', 'i want hamburger']) assert.ok(says('food0', s), s);
  for (const s of ['where is the subway station', "where's the subway station", 'excuse me where is the subway station', 'how do i get to the subway station', "i'm looking for the subway station", 'could you tell me how to get to the subway station']) assert.ok(says('street1', s), s);
  for (const s of ["let's go swimming", 'do you wanna go swimming with me', "why don't we go swimming together", 'how about swimming']) assert.ok(says('phone2', s), s);
  for (const [k, x] of [['food4', 'some napkins please'], ['street4', 'thanks for your help'], ['lost1', 'a small red bag'], ['pen4', 'no thanks'], ['taxi1', 'yes i have to be there by 3:00'], ['post2', 'close and books'], ['guide2', "no it's a 10-minute walk"], ['ride1', 'good idea'], ['street2', 'is it far away'], ['santa4', 'go out the door'], ['zombie4', '3 times a day'], ['dino4', 'run'], ['order3', "it's good but it's a little hot"], ['lost2', 'i left my bag on the subway']]) assert.ok(says(k, x), x);
  assert.ok(says('pen3', "i'll take 2")); assert.ok(says('phone3', "let's meet at 2:00")); assert.ok(says('hotel2', 'what is the wifi password'));
  assert.ok(says('movie0', 'to ticket please', 'two ticket please')); assert.ok(says('clothes0', 'i want to buy a tshirt'));
});
test('a different meaning does not count', () => {
  const no = [['food0', 'i want a pizza'], ['food0', 'hamburger'.slice(0, 3)], ['food0', "i don't want a burger"], ['food0', 'can i have two burgers'], ['food2', 'to go please'], ['street1', 'where is the bus station'], ['pen3', "i'll take it"], ['pen3', "i'll take three"], ['pen4', 'yes please'],
    ['clothes2', "it's too big"], ['doctor1', 'last week'], ['airport2', 'for two weeks'], ['phone1', 'are you free on sunday'], ['phone3', "let's meet at three"], ['lost4', "no it's not mine"], ['friend1', 'where is he from'], ['bus3', 'where should i get on'], ['hotel4', 'my room is too hot'], ['street0', 'yes'], ['doctor3', 'when should i eat this medicine'], ['pen1', 'how many is it'], ['taxi1', 'yes i have to be there by four'], ['guide1', 'go straight and turn left'], ['hair0', "don't cut it short"], ['soccer1', "i don't think so"], ['refund2', 'two weeks ago'], ['sorry3', 'i will do it again'], ['santa1', 'i was waiting for you'], ['zombie1', 'vegetables are bad for you'], ['sea4', "i'm not okay now"], ['ant4', "i'm getting smaller"], ['friend0', '']];
  for (const [k, s] of no) assert.ok(!says(k, s), `${k}: ${s}`);
});
test('no answer of one turn passes for another turn in the same scene', () => {
  for (const t of TURNS) for (const o of turnsOf(t.scene)) if (o !== t) assert.ok(!bestPhrase([o.ex], t.answers).ok, `${o.ex} -> ${t.ex}`);
});
test('scenes: easy unseen ones first, then the missed one, and records survive a reload', () => {
  const s = createState(T), rng = seededRng(3);
  const seen = [];
  for (let i = 0; i < 45; i++) { const id = nextScene(s, rng); seen.push(id); recordScene(s, turnsOf(id).map(t => ({ key: t.key, correct: true }))); }
  assert.equal(new Set(seen).size, 45);
  const levels = seen.map(id => SCENES.find(x => x.id === id).level); assert.deepEqual(levels, [...levels].sort());
  assert.ok(sceneList(s).every(x => x.done === 5));
  recordScene(s, [{ key: 'scene:bus2', correct: false }]);
  assert.equal(nextScene(s, rng), 'bus'); assert.equal(sceneList(s).find(x => x.id === 'bus').done, 4);
  assert.deepEqual(wrongNotes(s).find(g => g.id === 'scene').items.map(x => x.key), ['scene:bus2']);
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(s))).stats.scenes, s.stats.scenes);
});

const K = 'scene:food4', at = n => addDays(T, n);
const say = (s, correct, day, extra = {}, key = K) => { recordScene(s, [{ key, correct, ...extra }], day); return s.stats.scenes[key]; };
const due = (s, day, n) => dueLines(s, day, n).map(x => x.key);
test('a missed line comes back after 1, 3 and 7 days, then leaves', () => {
  const s = createState(T);
  assert.deepEqual(say(s, false, T), { right: 0, wrong: 1, missed: true, box: 0, due: at(1) });
  assert.deepEqual(due(s, T), []); assert.deepEqual(due(s, at(1)), [K]);
  say(s, true, T); // 정한 날 전에 맞힘: 노트에서는 빠지지만 날짜는 그대로
  assert.deepEqual(s.stats.scenes[K], { right: 1, wrong: 1, missed: false, box: 0, due: at(1) });
  say(s, true, at(2)); assert.deepEqual([s.stats.scenes[K].box, s.stats.scenes[K].due], [1, at(5)]);
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(s))).stats.scenes, s.stats.scenes);
  say(s, true, at(5)); assert.deepEqual([s.stats.scenes[K].box, s.stats.scenes[K].due], [2, at(12)]);
  assert.deepEqual(due(s, at(11)), []);
  assert.deepEqual(say(s, true, at(12)), { right: 4, wrong: 1, missed: false });
  assert.deepEqual(due(s, at(99)), []);
});
test('a wrong answer restarts, half credit keeps the box and asks again tomorrow', () => {
  const s = createState(T);
  say(s, false, T); say(s, true, at(1)); // 상자 1, at(4)
  say(s, true, at(2), { hint: true }); assert.equal(s.stats.scenes[K].due, at(4)); // 정한 날 전
  say(s, true, at(4), { hint: true }); assert.deepEqual([s.stats.scenes[K].box, s.stats.scenes[K].due], [1, at(5)]);
  say(s, false, at(5)); assert.deepEqual([s.stats.scenes[K].box, s.stats.scenes[K].due], [0, at(6)]);
});
test('lines never missed get no schedule, and no day means no schedule', () => {
  const s = createState(T);
  assert.deepEqual(say(s, true, T), { right: 1, wrong: 0, missed: false });
  assert.deepEqual(say(s, true, T, { hint: true }), { right: 2, wrong: 0, missed: false });
  assert.deepEqual(say(s, false), { right: 2, wrong: 1, missed: true });
});
test('older saves: a missed line without a day is due now', () => {
  const old = () => { const s = createState(T); s.stats.scenes = { [K]: { right: 0, wrong: 1, missed: true }, 'scene:food1': { right: 3, wrong: 1, missed: false } }; return s; };
  let s = old(); assert.deepEqual(due(s, T), [K]);
  assert.deepEqual(say(s, true, T), { right: 1, wrong: 1, missed: false, box: 1, due: at(3) });
  s = old(); assert.deepEqual(say(s, true, T, { hint: true }), { right: 1, wrong: 1, missed: false, box: 0, due: at(1) });
  assert.deepEqual(dueLines(createState(T), T), []);
});
test('due lines: longest overdue first, stable, at most n, each fit to stand alone', () => {
  const s = createState(T);
  for (const [key, day] of [['scene:food4', 2], ['scene:bus2', 0], ['scene:friend1', 0], ['scene:hair0', 1]]) say(s, false, at(day), {}, key);
  const tie = TURNS.map(t => t.key).filter(k => ['scene:bus2', 'scene:friend1'].includes(k));
  assert.deepEqual(due(s, at(3)), [...tie, 'scene:hair0']);
  assert.deepEqual(due(s, at(3), 9), [...tie, 'scene:hair0', 'scene:food4']);
  assert.deepEqual(due(s, at(1)), tie);
  const last = dueLines(s, at(3), 9).at(-1);
  assert.ok(last.say && last.ex && last.role && last.place === '🍔 음식점'); assert.equal(last.end, null);
  assert.ok(turn('food4').end); // 원래 대화의 닫는 말은 그대로
});
