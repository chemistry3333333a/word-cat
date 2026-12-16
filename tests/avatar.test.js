import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, itemsFor, canBuy, buy, equip, availableStars, SLOTS } from '../js/core/avatar.js';
import { createState } from '../js/core/store.js';
import { levelFromXp } from '../js/core/rewards.js';

const T = '2026-12-16';
const xpForLevel = n => 25 * n * (n - 1); // levelFromXp 누적 경험치
function mk({ character = 'cat', stars = 0, level = 1 } = {}) {
  const s = createState(T);
  s.profile.character = character;
  s.stats.stars = stars;
  s.stats.xp = xpForLevel(level);
  return s;
}
const cheap = ch => itemsFor(ch).find(i => i.unlockLevel === 1);
const locked = ch => itemsFor(ch).find(i => i.unlockLevel > 1);

test('xp helper matches levelFromXp', () => {
  for (const n of [1, 3, 5, 8, 12]) assert.equal(levelFromXp(xpForLevel(n)).level, n);
});

test('12 items per character, 3 per slot', () => {
  for (const ch of ['cat', 'blocky']) {
    const list = itemsFor(ch);
    assert.equal(list.length, 12);
    for (const slot of SLOTS) assert.equal(list.filter(i => i.slot === slot).length, 3, `${ch} ${slot}`);
  }
  assert.equal(ITEMS.length, 24);
  assert.equal(new Set(ITEMS.map(i => i.id)).size, 24);
  assert.deepEqual(SLOTS, ['hat', 'face', 'body', 'hand']);
});

test('item fields are valid', () => {
  for (const it of ITEMS) {
    assert.ok(it.price >= 20 && it.price <= 150, it.id);
    assert.ok([1, 3, 5, 8, 12].includes(it.unlockLevel), it.id);
    assert.ok(it.name && it.icon, it.id);
  }
  for (const ch of ['cat', 'blocky']) {
    assert.ok(itemsFor(ch).some(i => i.unlockLevel === 1));
    assert.ok(itemsFor(ch).some(i => i.unlockLevel > 1));
  }
});

test('canBuy ok when enough stars and level', () => {
  const s = mk({ stars: 200, level: 12 });
  assert.deepEqual(canBuy(s, cheap('cat').id), { ok: true });
});

test('canBuy: not enough stars', () => {
  const it = cheap('cat');
  const s = mk({ stars: it.price - 3 });
  assert.deepEqual(canBuy(s, it.id), { ok: false, reason: '별이 3개 더 필요해' });
});

test('canBuy: spent stars count against available', () => {
  const it = cheap('cat');
  const s = mk({ stars: it.price });
  s.stats.starsSpent = 5;
  assert.equal(availableStars(s), it.price - 5);
  assert.deepEqual(canBuy(s, it.id), { ok: false, reason: '별이 5개 더 필요해' });
});

test('canBuy: level too low', () => {
  const it = locked('cat');
  const s = mk({ stars: 999, level: it.unlockLevel - 1 });
  assert.deepEqual(canBuy(s, it.id), { ok: false, reason: `Lv.${it.unlockLevel}에 열려` });
});

test('canBuy: already owned', () => {
  const it = cheap('cat');
  const s = mk({ stars: 999 });
  s.avatar.owned.cat.push(it.id);
  assert.deepEqual(canBuy(s, it.id), { ok: false, reason: '이미 갖고 있어' });
});

test('canBuy: other character item', () => {
  const s = mk({ character: 'cat', stars: 999, level: 12 });
  assert.deepEqual(canBuy(s, cheap('blocky').id), { ok: false, reason: '다른 캐릭터 아이템이야' });
});

test('canBuy: unknown item', () => {
  assert.equal(canBuy(mk({ stars: 999 }), 'nope').ok, false);
});

test('buy reduces available stars and adds to owned', () => {
  const it = cheap('cat');
  const s = mk({ stars: 200 });
  buy(s, it.id);
  assert.equal(s.stats.starsSpent, it.price);
  assert.equal(availableStars(s), 200 - it.price);
  assert.deepEqual(s.avatar.owned.cat, [it.id]);
  assert.deepEqual(s.avatar.owned.blocky, []);
});

test('buy throws when canBuy fails', () => {
  const s = mk({ stars: 0 });
  assert.throws(() => buy(s, cheap('cat').id));
  assert.equal(s.stats.starsSpent, 0);
});

test('equip owned item, then unequip with null', () => {
  const it = cheap('cat');
  const s = mk({ stars: 200 });
  buy(s, it.id);
  assert.equal(equip(s, it.id, it.slot), true);
  assert.equal(s.avatar.equipped.cat[it.slot], it.id);
  assert.equal(equip(s, null, it.slot), true);
  assert.equal(s.avatar.equipped.cat[it.slot], undefined);
});

test('equip refuses unowned item', () => {
  const it = cheap('cat');
  const s = mk({ stars: 200 });
  assert.equal(equip(s, it.id, it.slot), false);
  assert.deepEqual(s.avatar.equipped.cat, {});
});

test('equip refuses other character item even if owned', () => {
  const it = cheap('blocky');
  const s = mk({ character: 'cat', stars: 200 });
  s.avatar.owned.blocky.push(it.id);
  assert.equal(equip(s, it.id, it.slot), false);
  assert.deepEqual(s.avatar.equipped.cat, {});
  assert.deepEqual(s.avatar.equipped.blocky, {});
});

test('equip refuses wrong slot', () => {
  const it = cheap('cat');
  const s = mk({ stars: 200 });
  buy(s, it.id);
  const other = SLOTS.find(x => x !== it.slot);
  assert.equal(equip(s, it.id, other), false);
});

test('switching character keeps stars, level and each character items', () => {
  const s = mk({ character: 'cat', stars: 300, level: 5 });
  const c = cheap('cat');
  buy(s, c.id); equip(s, c.id, c.slot);
  s.profile.character = 'blocky';
  const b = cheap('blocky');
  buy(s, b.id); equip(s, b.id, b.slot);
  assert.equal(availableStars(s), 300 - c.price - b.price);
  assert.equal(levelFromXp(s.stats.xp).level, 5);
  assert.deepEqual(s.avatar.owned.cat, [c.id]);
  assert.deepEqual(s.avatar.owned.blocky, [b.id]);
  assert.equal(s.avatar.equipped.cat[c.slot], c.id);
  assert.equal(s.avatar.equipped.blocky[b.slot], b.id);
  s.profile.character = 'cat';
  assert.deepEqual(canBuy(s, c.id), { ok: false, reason: '이미 갖고 있어' });
});
