// 캐릭터 꾸미기 — 순수 로직 (DOM 없음)
import { levelFromXp } from './rewards.js';

export const SLOTS = ['hat', 'face', 'body', 'hand', 'back', 'pet', 'skin', 'aura', 'emote'];
export const SLOT_NAMES = { hat: '모자', face: '얼굴', body: '옷', hand: '손', back: '등', pet: '친구', skin: '스타일', aura: '효과', emote: '동작' };
export const CHARACTERS = ['cat', 'blocky'];

// 고를 수 있는 친구. 같은 묶음(character)끼리는 별로 산 아이템을 함께 쓰고 모습만 다르다(profile.breed·block)
export const GROUP_NAMES = { cat: '고양이', blocky: '블록 친구' };
export const FRIENDS = [
  ['cat', 'cat', '치즈냥이'], ['tuxedo', 'cat', '턱시도냥이'], ['calico', 'cat', '삼색냥이'], ['siamese', 'cat', '샴냥이'],
  ['fold', 'cat', '접힌귀냥이'], ['fluffy', 'cat', '복슬냥이'], ['leopard', 'cat', '표범냥이'],
  ['tabby', 'cat', '고등어냥이'], ['cow', 'cat', '젖소냥이'], ['tiger', 'cat', '호랑냥이'], ['persian', 'cat', '페르시안냥이'], ['lynx', 'cat', '스라소니냥이'],
  ['sphynx', 'cat', '스핑크스냥이'], ['raccoon', 'cat', '너구리냥이'], ['heart', 'cat', '하트냥이'], ['moon', 'cat', '달밤냥이'],
  ['blocky', 'blocky', '블록 친구'], ['pigtails', 'blocky', '양갈래 친구'], ['curly', 'blocky', '곱슬 친구'], ['bear', 'blocky', '블록 곰'],
  ['robo', 'blocky', '블록 로봇'], ['ninja', 'blocky', '블록 닌자'], ['monster', 'blocky', '블록 괴물'],
].map(([id, character, name]) => ({ id, character, name }));
const KEEP = { cat: 'breed', blocky: 'block' }; // 다른 묶음에 갔다 와도 고르던 모습을 기억한다
export const friendById = id => FRIENDS.find(f => f.id === id) || FRIENDS[0];
export function friendOf(state) {
  const ch = state.profile.character === 'blocky' ? 'blocky' : 'cat', id = state.profile[KEEP[ch]];
  return FRIENDS.find(f => f.id === id && f.character === ch) || friendById(ch);
}
export function setFriend(state, id) {
  const f = friendById(id);
  state.profile.character = f.character;
  state.profile[KEEP[f.character]] = f.id;
  return f;
}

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
  // 두 캐릭터가 같은 그림을 쓰는 것(옷만 따로 그린다). 레벨이 오를수록 비싸고 귀하다
  ...CHARACTERS.flatMap(ch => [
    ['santa', 'hat', '산타 모자', '🎅', 130, 10],
    ['chef', 'hat', '요리사 모자', '👨‍🍳', 180, 15],
    ['pirate', 'hat', '해적 모자', '🏴‍☠️', 260, 22],
    ['mustache', 'face', '멋쟁이 콧수염', '🥸', 120, 10],
    ['monocle', 'face', '외알 안경', '🧐', 170, 15],
    ['goggles', 'face', '모험가 고글', '🥽', 240, 20],
    ch === 'cat' ? ['bell', 'body', '방울 목걸이', '🔔', 130, 10] : ['overalls', 'body', '멜빵바지', '👖', 130, 10],
    ['raincoat', 'body', '노란 비옷', '☔', 190, 15],
    ['space', 'body', '우주복', '👩‍🚀', 320, 28],
    ['icecream', 'hand', '아이스크림', '🍦', 120, 10],
    ['magnifier', 'hand', '탐정 돋보기', '🔍', 180, 15],
    ['guitar', 'hand', '기타', '🎸', 280, 25],
    ['chick', 'pet', '병아리', '🐥', 150, 5],
    ['puppy', 'pet', '강아지', '🐶', 200, 10],
    ['penguin', 'pet', '펭귄', '🐧', 280, 16],
    ['unicorn', 'pet', '유니콘', '🦄', 380, 22],
    ['robot', 'pet', '로봇', '🤖', 450, 28],
    ['dragon', 'pet', '아기 용', '🐲', 600, 35],
    ['backpack', 'back', '책가방', '🎒', 60, 3],
    ['angel', 'back', '천사 날개', '👼', 180, 8],
    ['butterfly', 'back', '나비 날개', '🦋', 200, 12],
    ['batwing', 'back', '박쥐 날개', '🦇', 220, 14],
    ['jetpack', 'back', '제트팩', '🚀', 260, 18],
    ['rainbow', 'back', '무지개 날개', '🌈', 480, 30],
    ['hearts', 'aura', '하트 뿅뿅', '💕', 80, 4],
    ['bubbles', 'aura', '비눗방울', '🫧', 100, 6],
    ['notes', 'aura', '음악 소리', '🎵', 140, 9],
    ['sparkle', 'aura', '반짝반짝 별', '✨', 200, 13],
    ['thunder', 'aura', '찌릿찌릿 번개', '⚡', 300, 20],
    ['fire', 'aura', '활활 불꽃', '🔥', 420, 26],
    ['float', 'emote', '둥실둥실', '🎈', 70, 3],
    ['sway', 'emote', '흔들흔들', '🎶', 90, 5],
    ['hop', 'emote', '통통 점프', '🦘', 130, 8],
    ['spin', 'emote', '빙글빙글', '🌀', 200, 12],
    ['robotdance', 'emote', '로봇 춤', '🤖', 280, 18],
    ['party', 'emote', '신나는 춤', '🕺', 400, 25],
    ['wave', 'emote', '까딱까딱 인사', '👋', 60, 2],
    ['jelly', 'emote', '말랑말랑 젤리', '🍮', 110, 7],
    ['twirl', 'emote', '발레 돌기', '🩰', 160, 10],
    ['roll', 'emote', '데굴데굴', '🥎', 240, 15],
    ...(ch === 'cat' ? [
      ['skin1', 'skin', '회색 고양이', '🐱', 50, 2],
      ['skin2', 'skin', '까만 고양이', '🐈‍⬛', 80, 4],
      ['skin3', 'skin', '눈처럼 하얀 고양이', '🤍', 120, 7],
      ['skin4', 'skin', '딸기 고양이', '🍓', 180, 11],
      ['skin5', 'skin', '민트 고양이', '🍃', 240, 16],
      ['skin6', 'skin', '은하수 고양이', '🌌', 500, 32],
    ] : [
      ['skin1', 'skin', '파란 단짝', '💙', 50, 2],
      ['skin2', 'skin', '까만 머리', '🖤', 80, 4],
      ['skin3', 'skin', '금발 머리', '💛', 120, 7],
      ['skin4', 'skin', '분홍 머리', '🩷', 180, 11],
      ['skin5', 'skin', '초록 머리', '💚', 240, 16],
      ['skin6', 'skin', '은하수 친구', '🌌', 500, 32],
    ]),
  ].map(([id, ...rest]) => it(`${ch}-${id}`, ch, ...rest))),
  // 왕 보스를 이겨야만 받는 것: n번째 왕 보스(10·20·30·40단계)
  ...CHARACTERS.flatMap(ch => [
    ['kingcrown', 'hat', '용왕의 왕관', '👑'],
    ['kingcape', 'body', '용왕의 망토', '🧣'],
    ['kingdragon', 'pet', '황금 아기 용', '🐉'],
    ['kingsword', 'hand', '번개 검', '⚡'],
  ].map(([id, slot, name, icon], i) => ({ ...it(`${ch}-${id}`, ch, slot, name, icon, 0), king: i + 1 }))),
];

const BY_ID = new Map(ITEMS.map(i => [i.id, i]));

export function itemById(id) { return BY_ID.get(id) || null; }
export function itemsFor(character) { return ITEMS.filter(i => i.character === character); }

// 귀한 정도: 값에서 정한다(왕의 보물은 언제나 전설)
export const RARITY = { common: '보통', rare: '희귀', epic: '영웅', legend: '전설' };
export const rarityOf = item => (item.king || item.price > 350 ? 'legend' : item.price > 200 ? 'epic' : item.price > 100 ? 'rare' : 'common');

// 가진 것 중에서 아무거나 입기. 칸마다 비워 두기도 한다
export function randomOutfit(state, rng = Math.random) {
  const ch = state.profile.character, a = ensureAvatar(state);
  a.equipped[ch] = {};
  for (const slot of SLOTS) {
    const mine = itemsFor(ch).filter(i => i.slot === slot && a.owned[ch].includes(i.id));
    if (mine.length && rng() < .8) a.equipped[ch][slot] = mine[Math.floor(rng() * mine.length)].id;
  }
  // 모두 비면 고장처럼 보인다: 하나는 꼭 입는다
  const any = itemsFor(ch).filter(i => a.owned[ch].includes(i.id));
  if (any.length && !Object.keys(a.equipped[ch]).length) { const i = any[Math.floor(rng() * any.length)]; a.equipped[ch][i.slot] = i.id; }
}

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
  if (item.king) return { ok: false, reason: `게임 지도 ${item.king * 10}단계 왕 보스를 이기면 받아` };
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

// 왕 보스를 이긴 상. 처음이면 별 100개와 그 왕의 보물(두 캐릭터 모두), 보물이 더 없으면 별 200개
export const KING_STARS = 100;
export function grantKing(state, no, first) {
  const owned = ensureAvatar(state).owned;
  const items = ITEMS.filter(i => i.king === no && !owned[i.character].includes(i.id));
  items.forEach(i => owned[i.character].push(i.id));
  const stars = first ? (items.length ? KING_STARS : KING_STARS * 2) : 0;
  state.stats.stars += stars;
  return items.length || stars ? { item: items.find(i => i.character === state.profile.character) || items[0] || null, stars } : null;
}
