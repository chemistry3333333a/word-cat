// 보물상자 보상(순수 함수): 무엇이 나올지 몰라야 열 때 두근거린다
//   5%  대박: 별 100개
//   40% 꾸미기 아이템(살 수 있는 레벨의, 별 150개 이하인 안 가진 것). 없으면 별 50개
//   20% XP 2배 티켓: 다음 3판 XP 두 배
//   35% 별 20·30·40·50개 중 하나
import { itemsFor, ensureAvatar, currentLevel } from './avatar.js';

export const CHEST_STARS = [20, 30, 40, 50];
export const JACKPOT_STARS = 100;
export const BOOST_ROUNDS = 3;

export const CHEST_ITEM_MAX = 150; // 더 비싼 것은 별을 모아 사야 한다

const giveStars = (state, n) => { state.stats.stars += n; return { stars: n }; };

export function rollChest(state, rng = Math.random) {
  const ch = state.profile.character, owned = ensureAvatar(state).owned[ch] || [];
  const items = itemsFor(ch).filter(i => !owned.includes(i.id) && i.unlockLevel <= currentLevel(state) && !i.king && i.price <= CHEST_ITEM_MAX);
  const r = rng();
  if (r < 0.05) return { ...giveStars(state, JACKPOT_STARS), jackpot: true };
  if (r < 0.45) {
    if (!items.length) return giveStars(state, 50);
    const item = items[Math.floor(rng() * items.length)];
    owned.push(item.id);
    return { item };
  }
  if (r < 0.65) {
    state.stats.xpBoost = (state.stats.xpBoost || 0) + BOOST_ROUNDS;
    return { boost: BOOST_ROUNDS };
  }
  return giveStars(state, CHEST_STARS[Math.floor(rng() * CHEST_STARS.length)]);
}

// 홈의 보물상자(주말 보스 처치, 7일 연속 목표)
export function openChest(state, rng = Math.random) {
  const c = state.stats.chests.find(x => !x.opened);
  if (!c) return null;
  c.opened = true;
  return rollChest(state, rng);
}
