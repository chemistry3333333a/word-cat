import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, itemsFor, canBuy, buy, equip, availableStars, SLOTS, grantKing, rarityOf, randomOutfit, SLOT_NAMES } from '../js/core/avatar.js';
import { hasArt } from '../js/ui/avatar-svg.js';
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

test('58 shop items per character, 6 per slot (10 motions), 4 more from kings, all of them drawn', () => {
  for (const ch of ['cat', 'blocky']) {
    const list = itemsFor(ch).filter(i => !i.king);
    assert.deepEqual(itemsFor(ch).filter(i => i.king).map(i => i.king), [1, 2, 3, 4]);
    assert.equal(list.length, 58);
    for (const slot of SLOTS) assert.equal(list.filter(i => i.slot === slot).length, slot === 'emote' ? 10 : 6, `${ch} ${slot}`);
  }
  assert.equal(ITEMS.length, 124);
  assert.equal(new Set(ITEMS.map(i => i.id)).size, 124);
  assert.deepEqual(ITEMS.filter(i => !hasArt(i.id)).map(i => i.id), []);
  assert.deepEqual(SLOTS, ['hat', 'face', 'body', 'hand', 'back', 'pet', 'skin', 'aura', 'emote']);
});

test('item fields are valid', () => {
  for (const it of ITEMS) {
    if (it.king) { assert.equal(it.price, 0); continue; }
    assert.ok(it.price >= 20 && it.price <= 600, it.id);
    assert.ok(it.unlockLevel >= 1 && it.unlockLevel <= 35, it.id);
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

import { rollChest } from '../js/core/chest.js';
test('king treasures cannot be bought or found in chests, only won once for both characters', () => {
  const s = mk({ stars: 9999, level: 40 });
  assert.deepEqual(canBuy(s, 'cat-kingcrown'), { ok: false, reason: '게임 지도 10단계 왕 보스를 이기면 받아' });
  for (let i = 0; i < 400; i++) rollChest(s, () => (i % 7 === 0 ? 0.2 : (i * 0.137) % 1));
  assert.ok(![...s.avatar.owned.cat].some(id => id.includes('king')));
  const before = s.stats.stars, r = grantKing(s, 1, true);
  assert.deepEqual([r.item.id, r.stars, s.stats.stars - before], ['cat-kingcrown', 100, 100]);
  assert.ok(s.avatar.owned.blocky.includes('blocky-kingcrown'));
  assert.equal(grantKing(s, 1, false), null);
  assert.deepEqual(grantKing(s, 9, true), { item: null, stars: 200 });
});

test('rarity follows the price, and every slot has a name', () => {
  assert.deepEqual([{ price: 100 }, { price: 101 }, { price: 201 }, { price: 351 }, { price: 0, king: 1 }].map(rarityOf), ['common', 'rare', 'epic', 'legend', 'legend']);
  assert.ok(SLOTS.every(x => SLOT_NAMES[x]));
});
test('a random outfit only uses owned items, one per slot', () => {
  const s = mk({ stars: 9999, level: 40 });
  itemsFor('cat').filter(i => i.price && i.price < 150).forEach(i => buy(s, i.id));
  randomOutfit(s, () => .9); // 모든 칸이 비는 운이어도 하나는 입는다
  assert.equal(Object.keys(s.avatar.equipped.cat).length, 1);
  for (let i = 0; i < 50; i++) {
    randomOutfit(s);
    for (const [slot, id] of Object.entries(s.avatar.equipped.cat)) { assert.ok(s.avatar.owned.cat.includes(id)); assert.equal(itemsFor('cat').find(x => x.id === id).slot, slot); }
  }
});

import { FRIENDS, friendOf, setFriend, isOwned } from '../js/core/avatar.js';
import { migrate } from '../js/core/store.js';
test('sixteen cats and seven block friends, each with its own drawing', () => {
  assert.equal(FRIENDS.filter(f => f.character === 'cat').length, 16);
  assert.equal(FRIENDS.filter(f => f.character === 'blocky').length, 7);
  assert.equal(new Set(FRIENDS.map(f => f.name)).size, 23);
  assert.deepEqual(FRIENDS.filter(f => !hasArt(f.id)).map(f => f.id), []);
});
test('cats share clothes, the chosen cat is remembered, old saves keep the cheese cat', () => {
  const s = mk({ stars: 300 }), item = cheap('cat');
  buy(s, item.id); equip(s, item.id, item.slot);
  setFriend(s, 'calico');
  assert.deepEqual([s.profile.character, friendOf(s).id, isOwned(s, item.id), s.avatar.equipped.cat[item.slot]], ['cat', 'calico', true, item.id]);
  setFriend(s, 'blocky'); assert.equal(friendOf(s).id, 'blocky'); assert.equal(s.profile.breed, 'calico');
  const old = JSON.parse(JSON.stringify(mk())); delete old.profile.breed;
  assert.equal(friendOf(migrate(old)).id, 'cat');
  assert.equal(friendOf(migrate(JSON.parse(JSON.stringify({ ...s, profile: { ...s.profile, character: 'cat' } })))).id, 'calico');
});
test('block friends share clothes too, and each group remembers its last pick', () => {
  const s = mk({ character: 'blocky', stars: 300 }), item = cheap('blocky');
  assert.equal(friendOf(s).id, 'blocky');
  buy(s, item.id); setFriend(s, 'robo');
  assert.deepEqual([s.profile.character, friendOf(s).id, isOwned(s, item.id)], ['blocky', 'robo', true]);
  setFriend(s, 'fold'); assert.equal(friendOf(s).id, 'fold');
  s.profile.character = 'blocky'; assert.equal(friendOf(migrate(JSON.parse(JSON.stringify(s)))).id, 'robo');
});
