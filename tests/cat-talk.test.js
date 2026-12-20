import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catGreeting, daysAway, isBirthday, birthdayPartyDue } from '../js/core/cat-talk.js';
import { createState } from '../js/core/store.js';

const T = '2026-12-20';
const played = (s, d) => { s.days[d] = { rounds: 1 }; };

test('the cat misses a child who stayed away three days or more', () => {
  const s = createState(T);
  s.profile.name = '민수';
  assert.equal(catGreeting(s, T), null); // 처음엔 인사 없음
  played(s, '2026-12-18');
  assert.equal(daysAway(s, T), 2);
  assert.equal(catGreeting(s, T), null);
  s.days = {}; played(s, '2026-12-16');
  assert.equal(catGreeting(s, T), '민수, 보고 싶었다냥! 😻 4일 만이야');
  played(s, T); // 오늘 이미 했으면 조용히
  assert.equal(catGreeting(s, T), null);
  s.days = {}; played(s, '2026-12-01');
  assert.match(catGreeting(s, T), /너무 보고 싶었다냥.*19일 만이야/);
});

test('birthday greeting comes first and the party shows once a year', () => {
  const s = createState(T);
  played(s, '2026-12-01');
  s.profile.birthday = '12-20';
  assert.ok(isBirthday(s, T));
  assert.match(catGreeting(s, T), /^생일 축하해! 🎂/);
  assert.ok(birthdayPartyDue(s, T));
  s.stats.birthdayParty = '2026';
  assert.ok(!birthdayPartyDue(s, T));
  assert.ok(!isBirthday(s, '2026-12-21'));
});
