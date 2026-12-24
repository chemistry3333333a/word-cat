// 단어 도감: 세 번 맞힌 단어는 카드가 된다('아는 단어'로 넘긴 것은 한 번 확인하면). 맞힌 횟수는 줄지 않으니 한 번 모은 카드는 사라지지 않는다
// 단어 지도와 같은 10단어가 한 묶음. 묶음을 다 모으면 금색으로 바꾸고 별을 받는다(stats.dexGold)
import { STAGES, STAGE_NAMES, lookupWord, wordKey } from './words.js';

export const CARD_RIGHTS = 3;
export const GOLD_STARS = 20;
export const PACK_SIZE = 10;

export const cardNeed = p => (p?.skipped ? 1 : CARD_RIGHTS);
export const cardLeft = p => Math.max(0, cardNeed(p) - (p?.right || 0));
export const hasCard = p => !!p && p.status !== 'new' && cardLeft(p) === 0;

function packsOf(state, stage, words) {
  const gold = state.stats.dexGold || [];
  return Array.from({ length: Math.ceil(words.length / PACK_SIZE) }, (_, i) => {
    const ws = words.slice(i * PACK_SIZE, (i + 1) * PACK_SIZE), id = `${stage}:${i}`;
    const got = ws.filter(w => hasCard(state.progress[w.key])).length;
    // 다 차지 않은 묶음(부모님 단어장의 끝)은 단어가 10개가 되면 금색이 될 수 있다
    return { id, stage, no: i, words: ws, got, full: got === PACK_SIZE, gold: gold.includes(id) };
  });
}

export function buildDex(state, basicIndex) {
  const by = Object.fromEntries(STAGES.map(st => [st, []]));
  for (const w of basicIndex.values()) by[w.stage].push(w);
  const books = STAGES.map(st => ({ id: st, name: STAGE_NAMES[st], packs: packsOf(state, st, by[st]) }));
  const mine = Object.keys(state.customWords).filter(k => !basicIndex.has(k)).map(k => lookupWord(state, k, basicIndex)).filter(Boolean);
  if (mine.length) books.push({ id: 'mine', name: '내 단어', packs: packsOf(state, 'mine', mine) });
  for (const b of books) {
    b.got = b.packs.reduce((n, p) => n + p.got, 0);
    b.total = b.packs.reduce((n, p) => n + p.words.length, 0);
  }
  const packs = books.flatMap(b => b.packs);
  // 완성에 가장 가까운 묶음
  const next = packs.filter(p => p.got && !p.full && p.words.length === PACK_SIZE).sort((a, b) => b.got - a.got)[0] || null;
  return { books, next, ready: packs.filter(p => p.full && !p.gold), got: books.reduce((n, b) => n + b.got, 0), total: books.reduce((n, b) => n + b.total, 0) };
}

export function claimGold(state, pack) {
  const gold = (state.stats.dexGold ||= []);
  if (!pack.full || gold.includes(pack.id)) return false;
  gold.push(pack.id);
  state.stats.stars += GOLD_STARS;
  return true;
}

// 한 판의 앞뒤를 견주어 새로 생긴 카드를 찾는다
export const cardsIn = (state, keys) => new Set(keys.map(wordKey).filter(k => hasCard(state.progress[k])));
export function newCards(state, basicIndex, keys, before) {
  const fresh = [...cardsIn(state, keys)].filter(k => !before.has(k));
  if (!fresh.length) return { words: [], packs: [] };
  const packs = buildDex(state, basicIndex).ready.filter(p => p.words.some(w => fresh.includes(w.key)));
  return { words: fresh.map(k => lookupWord(state, k, basicIndex)).filter(Boolean), packs };
}
