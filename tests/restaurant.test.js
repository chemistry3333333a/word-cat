import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FOODS, TWISTS, SHELF, TRAY_MAX, dish, twinOf, phraseEn, phraseKo, toRo, makeOrder, roundKinds, KINDS, RIDDLES, countTray, trayDiff, mixUp, pickOrders, recordOrders, restaurantLevel, restaurantRank } from '../js/core/restaurant.js';
import { createState, migrate } from '../js/core/store.js';
import { seededRng } from '../js/core/choices.js';

const T = '2026-12-25';
const trayOf = want => Object.entries(want).flatMap(([id, n]) => Array(n).fill(id));
const each = fn => { for (let level = 1; level <= 4; level++) for (let seed = 1; seed <= 300; seed++) fn(makeOrder(level, seededRng(seed)), level); };
const eachKind = fn => { for (let level = 1; level <= 4; level++) for (const kind of KINDS[level]) for (let seed = 1; seed <= 200; seed++) fn(makeOrder(level, seededRng(seed), { kind }), level, kind); };

test('phrases in both languages', () => {
  assert.equal(phraseEn('apple:', 1), 'an apple');
  assert.equal(phraseEn('icecream:', 1), 'an ice cream');
  assert.equal(phraseEn('icecream:s', 1), 'a small ice cream');
  assert.equal(phraseEn('sandwich:n', 2), 'two sandwiches with no tomatoes');
  assert.equal(phraseKo('burger:w', 3), '치즈 넣은 햄버거 세 개');
  assert.deepEqual(['두 개', '한 잔', '한 판', '한 접시', '한 그릇'].map(toRo), ['두 개로', '한 잔으로', '한 판으로', '한 접시로', '한 그릇으로']);
  assert.equal(new Set(Object.values(FOODS).map(f => f.emoji)).size, Object.keys(FOODS).length);
});

test('every order can be made from the shelf and fits the tray', () => eachKind((o, level) => {
  assert.equal(o.shelf.length, SHELF[level], o.en);
  assert.equal(new Set(o.shelf).size, o.shelf.length);
  const ids = Object.keys(o.want), total = trayOf(o.want).length;
  assert.ok(ids.length >= 1 && ids.every(id => o.shelf.includes(id) && o.want[id] >= 1), o.en);
  assert.ok(total <= TRAY_MAX, o.en);
  assert.deepEqual(trayDiff(o.want, trayOf(o.want)), []);
  for (const id of ids) if (twinOf(id)) assert.ok(o.shelf.includes(twinOf(id)), o.en);
  assert.ok(!/undefined|NaN| {2}/.test(o.en + o.ko[0]), o.en + o.ko[0]);
}));

test('levels 1 to 3 ask for exactly what is said, and level 1 always has a number to read', () => each((o, level) => {
  if (level === 4) return;
  for (const [id, n] of Object.entries(o.want)) assert.ok(o.en.toLowerCase().includes(phraseEn(id, n)), o.en);
  if (level === 1) assert.ok(/two|three/i.test(o.en), o.en);
}));

test('customers who change their mind: the first order alone is always wrong', () => {
  for (const kind of Object.keys(TWISTS)) for (let seed = 1; seed <= 200; seed++) {
    const o = makeOrder(4, seededRng(seed), { twist: kind });
    assert.equal(o.say.length, 2);
    const same = Object.entries(o.want).every(([id, n]) => o.say[0].en.toLowerCase().includes(phraseEn(id, n)));
    if (kind === 'cancel') assert.equal(Object.keys(o.want).length, 1); else assert.ok(!same, o.en);
  }
});

test('differences and the reason the cat gives', () => {
  const want = { 'juice:s': 1, 'apple:': 2 };
  assert.deepEqual(trayDiff(want, ['apple:', 'juice:s', 'apple:']), []);
  assert.deepEqual(trayDiff(want, ['apple:', 'juice:s']), [{ id: 'apple:', want: 2, got: 1 }]);
  assert.match(mixUp({ want: want }, ['apple:', 'apple:', 'juice:l']), /small/);
  assert.match(mixUp({ want: want }, ['juice:s']), /사과/);
  assert.match(mixUp({ want: want }, ['apple:', 'apple:', 'juice:s', 'egg:']), /달걀/);
  assert.match(mixUp({ want: want }, ['apple:', 'juice:s']), /몇 개/);
  assert.match(mixUp({ want: { 'burger:n': 1 } }, ['burger:w']), /with no cheese/);
  assert.deepEqual(countTray([dish('egg'), dish('egg')]), { 'egg:': 2 });
});

test('a round: five different orders and customers, the first one easier', () => {
  const s = createState(T);
  s.stats.restaurant = { read: 99, heard: 0, served: 99 };
  for (let seed = 1; seed <= 50; seed++) {
    const r = pickOrders(s, 5, seededRng(seed));
    assert.equal(new Set(r.map(o => o.key)).size, 5); assert.equal(new Set(r.map(o => o.face)).size, 5);
    assert.deepEqual(r.map(o => o.level), [3, 4, 4, 4, 4]);
    assert.deepEqual(pickOrders(s, 5, seededRng(seed), true).map(o => o.level), [1, 1, 1, 1, 1]);
  }
});

test('levels rise separately for reading and listening, hints do not count, the rank is shared', () => {
  const s = createState(T), many = (n, x) => Array.from({ length: n }, () => ({ key: 'k', correct: true, ...x }));
  recordOrders(s, many(5)); assert.deepEqual([restaurantLevel(s), restaurantLevel(s, true)], [2, 1]);
  recordOrders(s, [{ key: 'k', correct: false }]); assert.equal(restaurantLevel(s), 1);
  recordOrders(s, many(5, { hint: true }), true); assert.equal(restaurantLevel(s, true), 1);
  assert.equal(restaurantRank(s).served, 10); assert.equal(restaurantRank(s).name, '동네 식당');
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(s))).stats.restaurant, s.stats.restaurant);
});

test('riddles: every food is real, the confusing ones never share the shelf, and the answer is not given away', () => {
  assert.equal(new Set(RIDDLES.map(r => r.food)).size, RIDDLES.length);
  for (const r of RIDDLES) {
    assert.ok(FOODS[r.food] && r.not.every(x => FOODS[x]), r.food);
    if (r.food !== 'orange') assert.ok(!r.en.toLowerCase().includes(FOODS[r.food].one), r.en);
  }
  eachKind((o, level, kind) => {
    if (kind !== 'riddle') return;
    const r = RIDDLES.find(x => dishFood(o.main) === x.food);
    assert.ok(o.en.startsWith(r.en)); assert.ok(level > 1 || r.easy);
    assert.ok(!o.shelf.some(id => r.not.includes(dishFood(id))), o.en);
  });
});
const dishFood = id => id.split(':')[0];

test('groups, picky eaters and sizes ask for the right dish', () => {
  const N = { one: 1, two: 2, three: 3, four: 4 };
  eachKind((o, level, kind) => {
    const n = o.want[o.main];
    if (kind === 'group') {
      const people = N[o.en.match(/There are (\w+) of us/)[1]], each = N[o.say[1].en.replace(/^We each want /, '').split(' ')[0].toLowerCase()];
      assert.equal(n, people * each, o.en); assert.ok(n <= 6);
    }
    if (kind === 'picky') { assert.ok(o.main.endsWith(':n') && o.shelf.includes(o.main.replace(':n', ':w'))); assert.match(o.en, /don't like|can't eat/); }
    if (kind === 'compare') assert.ok(o.main.endsWith(/bigger|not the small/.test(o.en) ? ':l' : ':s'), o.en);
    if (kind !== 'basic') { assert.ok(o.tip); assert.equal(Object.keys(o.want).length, level > 2 ? 2 : 1); assert.equal(mixUp(o, ['x:']), o.tip); }
  });
});

test('a round mixes kinds: never the same twice in a row, every kind shows up', () => {
  for (let level = 1; level <= 4; level++) {
    const seen = new Set();
    for (let seed = 1; seed <= 60; seed++) {
      const ks = roundKinds(level, 5, seededRng(seed)); ks.forEach(k => seen.add(k));
      assert.ok(ks.every((k, i) => k !== ks[i - 1]), ks.join()); assert.ok(new Set(ks).size >= 3);
      assert.ok(KINDS[Math.max(1, level - 1)].includes(ks[0]));
    }
    assert.deepEqual([...seen].sort(), [...KINDS[level]].sort());
  }
});
