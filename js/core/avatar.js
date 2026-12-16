// 캐릭터 꾸미기 — 순수 로직 (DOM 없음)
import { levelFromXp } from './rewards.js';

export const SLOTS = ['hat', 'face', 'body', 'hand'];
export const SLOT_NAMES = { hat: '모자', face: '얼굴', body: '옷', hand: '손' };
export const CHARACTERS = ['cat', 'blocky'];

const it = (id, character, slot, name, icon, price, unlockLevel = 1) => ({ id, character, slot, name, icon, price, unlockLevel });

export const ITEMS = [
  // 고양이
  it('cat-ribbon', 'cat', 'hat', '리본', '🎀', 20),
  it('cat-crown', 'cat', 'hat', '왕관', '👑', 120, 8),
  it('cat-wizard', 'cat', 'hat', '마법사 모자', '🧙', 90, 5),
  it('cat-glasses', 'cat', 'face', '동그란 안경', '👓', 30),
  it('cat-starglasses', 'cat', 'face', '별 안경', '🤩', 60, 3),
  it('cat-mask', 'cat', 'face', '영웅 가면', '🦸', 100, 8),
  it('cat-scarf', 'cat', 'body', '목도리', '🧣', 40),
  it('cat-cape', 'cat', 'body', '망토', '🦇', 110, 5),
  it('cat-hoodie', 'cat', 'body', '후드티', '🧥', 70, 3),
  it('cat-fish', 'cat', 'hand', '생선', '🐟', 25),
  it('cat-wand', 'cat', 'hand', '마법 지팡이', '🪄', 150, 12),
  it('cat-balloon', 'cat', 'hand', '풍선', '🎈', 50, 3),
  // 블록 인물
  it('blocky-cap', 'blocky', 'hat', '야구 모자', '🧢', 20),
  it('blocky-helmet', 'blocky', 'hat', '우주 헬멧', '🪖', 100, 5),
  it('blocky-crown', 'blocky', 'hat', '왕관', '👑', 120, 8),
  it('blocky-glasses', 'blocky', 'face', '네모 안경', '👓', 30),
  it('blocky-sunglasses', 'blocky', 'face', '선글라스', '🕶️', 60, 3),
  it('blocky-headset', 'blocky', 'face', '헤드셋', '🎧', 90, 5),
  it('blocky-jacket', 'blocky', 'body', '재킷', '🧥', 40),
  it('blocky-hoodie', 'blocky', 'body', '후드티', '👕', 70, 3),
  it('blocky-armor', 'blocky', 'body', '기사 갑옷', '🛡️', 140, 12),
  it('blocky-sword', 'blocky', 'hand', '장난감 칼', '🗡️', 110, 8),
  it('blocky-book', 'blocky', 'hand', '영어책', '📘', 25),
  it('blocky-skateboard', 'blocky', 'hand', '스케이트보드', '🛹', 50, 3),
];

const BY_ID = new Map(ITEMS.map(i => [i.id, i]));

export function itemById(id) { return BY_ID.get(id) || null; }
export function itemsFor(character) { return ITEMS.filter(i => i.character === character); }

export function ensureAvatar(state) {
  if (!state.avatar) state.avatar = {};
  const a = state.avatar;
  if (!a.owned) a.owned = {};
  if (!a.equipped) a.equipped = {};
  for (const ch of CHARACTERS) {
    if (!Array.isArray(a.owned[ch])) a.owned[ch] = [];
    if (!a.equipped[ch] || typeof a.equipped[ch] !== 'object') a.equipped[ch] = {};
  }
  return a;
}

export function availableStars(state) {
  return (state.stats.stars || 0) - (state.stats.starsSpent || 0);
}
export function currentLevel(state) { return levelFromXp(state.stats.xp || 0).level; }
export function isOwned(state, itemId) {
  const item = itemById(itemId);
  return !!item && ensureAvatar(state).owned[item.character].includes(itemId);
}

export function canBuy(state, itemId) {
  const item = itemById(itemId);
  if (!item) return { ok: false, reason: '없는 아이템이야' };
  if (item.character !== state.profile.character) return { ok: false, reason: '다른 캐릭터 아이템이야' };
  if (isOwned(state, itemId)) return { ok: false, reason: '이미 갖고 있어' };
  if (currentLevel(state) < item.unlockLevel) return { ok: false, reason: `Lv.${item.unlockLevel}에 열려` };
  const lack = item.price - availableStars(state);
  if (lack > 0) return { ok: false, reason: `별이 ${lack}개 더 필요해` };
  return { ok: true };
}

export function buy(state, itemId) {
  const c = canBuy(state, itemId);
  if (!c.ok) throw new Error(c.reason);
  const item = itemById(itemId);
  state.stats.starsSpent = (state.stats.starsSpent || 0) + item.price;
  ensureAvatar(state).owned[item.character].push(itemId);
  return item;
}

export function equip(state, itemId, slot) {
  const ch = state.profile.character;
  if (!CHARACTERS.includes(ch) || !SLOTS.includes(slot)) return false;
  const a = ensureAvatar(state);
  if (itemId === null || itemId === undefined) {
    delete a.equipped[ch][slot];
    return true;
  }
  const item = itemById(itemId);
  if (!item || item.character !== ch || item.slot !== slot || !a.owned[ch].includes(itemId)) return false;
  a.equipped[ch][slot] = itemId;
  return true;
}
