import { test } from 'node:test';
import assert from 'node:assert/strict';
import { suggestGame } from '../js/core/suggest.js';
import { GAMES } from '../js/core/games.js';
import { createState } from '../js/core/store.js';
import { addDays } from '../js/core/date.js';

const T = '2026-12-17';
const ALL = ['DL', 'DT', 'RL', 'RP', 'RS', 'W'];
const ENVS = [{}, { hasVoice: false }, { hasMic: false }, { hasVoice: false, hasMic: false }];
const play = (s, day, games) => { s.days[day] = { games }; };

test('every suggestion is a real game with a line of text, and needs only what the device has', () => {
  for (const env of ENVS) {
    const seen = new Set(), s = createState(T);
    play(s, T, {});
    for (let i = 0; i < 60; i++) {
      const { id, text } = suggestGame(s, addDays(T, i), env);
      assert.ok(text);
      assert.ok(!(GAMES[id].voice && env.hasVoice === false) && !(GAMES[id].mic && env.hasMic === false), id);
      seen.add(id);
    }
    const want = ALL.filter(id => !(GAMES[id].voice && env.hasVoice === false) && !(GAMES[id].mic && env.hasMic === false));
    assert.deepEqual([...seen].sort(), want);
  }
});

test('stays the same all day, after a reload and after playing it', () => {
  const s = createState(T);
  play(s, addDays(T, -3), { RS: 2, A: 4 });
  const a = suggestGame(s, T);
  assert.deepEqual(suggestGame(s, T), a);
  play(s, T, { [a.id]: 5, RS: 1 });
  assert.deepEqual(suggestGame(JSON.parse(JSON.stringify(s)), T), a);
  const fresh = createState(T), b = suggestGame(fresh, T); // 첫날: 기록이 생기기 전과 후
  play(fresh, T, { [b.id]: 1 });
  assert.deepEqual(suggestGame(fresh, T), b);
});

test('never the same two days in a row, whatever was played', () => {
  for (const env of ENVS) {
    const s = createState(T);
    let last = null;
    for (let i = 0; i < 200; i++) {
      const day = addDays(T, i), { id } = suggestGame(s, day, env);
      assert.notEqual(id, last, `${day} ${JSON.stringify(env)}`);
      last = id;
      if (i % 3) play(s, day, { [i % 2 ? id : ALL[i % 6]]: i % 4 });
    }
  }
});

test('favours the games played least', () => {
  for (const least of ALL) {
    const s = createState(T);
    play(s, addDays(T, -1), Object.fromEntries(ALL.filter(id => id !== least).map(id => [id, 5])));
    const next = [0, 1].map(i => suggestGame(s, addDays(T, i)).id);
    assert.ok(next.includes(least), least); // 어제 권한 것이면 하루 쉬고 나온다
  }
  const s = createState(T);
  play(s, addDays(T, -1), { RS: 30 });
  const ids = Array.from({ length: 20 }, (_, i) => suggestGame(s, addDays(T, i)).id);
  assert.ok(!ids.includes('RS'));
  assert.equal(new Set(ids).size, 5); // 권해도 안 하면 다른 놀이도 돌아가며 나온다
});

test('says so when the game is new', () => {
  const s = createState(T);
  assert.match(suggestGame(s, T).text, /^새 놀이!/);
  play(s, addDays(T, -1), Object.fromEntries(ALL.map(id => [id, 1])));
  assert.doesNotMatch(suggestGame(s, T).text, /^새 놀이!/);
});
