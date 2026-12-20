// 지도의 특별 칸: 게임 · 보물상자 · 구역 보스. 안 해도 단어 칸은 계속 나아갈 수 있다
import { GAMES, eligibleWords } from './games.js';
import { reviewScore } from './progress.js';
import { shuffle } from './choices.js';
import { itemsFor, ensureAvatar, currentLevel } from './avatar.js';
import { CHEST_STARS } from './rewards.js';

const GAME_AFTER = [2, 4, 7];
const CHEST_AFTER = 5;
const ITEM_CHANCE = 0.5;
const ROTATION = ['listen', 'build', 'speed', 'spell'];
const FALLBACK = ['quiz', 'speed', 'spell', 'build', 'listen'];

const records = state => state.stats.mapStops || (state.stats.mapStops = {});

// 구역 하나의 단어 칸 → 특별 칸. key는 저장용이라 순서가 바뀌지 않는 값으로 만든다
export function buildStops(state, nodes, { keyBase, zoneIndex, isLast }) {
  const out = [];
  const words = (from, to) => nodes.slice(from, to).flatMap(n => n.words);
  let from = 0, gameNo = zoneIndex * GAME_AFTER.length;
  const add = (type, after, ws, extra = {}) => {
    const key = `${keyBase}:${zoneIndex}:${type}${type === 'boss' ? '' : after}`;
    const rec = state.stats.mapStops?.[key];
    const open = nodes.slice(0, after).every(n => n.status === 'done');
    out.push({ type, key, after, words: ws, status: !open ? 'lock' : rec ? 'done' : 'open', stars: rec?.stars || 0, ...extra });
  };
  for (let i = 1; i <= nodes.length; i++) {
    if (GAME_AFTER.includes(i)) { add('game', i, words(from, i), { group: ROTATION[gameNo++ % ROTATION.length] }); from = i; }
    if (i === CHEST_AFTER) add('chest', i, []);
  }
  const all = words(0, nodes.length);
  if (all.length >= GAMES.I.minWords) add('boss', nodes.length, all, { final: isLast });
  return out;
}

export function zoneSlots(nodes, stops) {
  return nodes.flatMap((n, i) => [n, ...stops.filter(s => s.after === i + 1)]);
}

export function findStop(map, key) {
  for (const z of map.zones) for (const s of z.stops) if (s.key === key) return s;
  return null;
}

const playable = (group, words, hasVoice) => Object.values(GAMES)
  .filter(x => x.group === group && (hasVoice || !x.voice) && eligibleWords(x.id, words).length >= x.minWords)
  .map(x => x.id);

// 음성이나 예문이 없어 원래 종류를 할 수 없으면 할 수 있는 종류로 바꾼다
export function stopGroup(stop, { hasVoice = true } = {}) {
  return [stop.group, ...FALLBACK].find(x => playable(x, stop.words, hasVoice).length) || null;
}

export function pickStopGame(stop, state, { hasVoice = true, rng = Math.random } = {}) {
  if (!stop || stop.status === 'lock' || stop.type === 'chest') return null;
  if (stop.type === 'boss') return 'I';
  const ids = playable(stopGroup(stop, { hasVoice }), stop.words, hasVoice);
  return ids.length ? ids[Math.floor(rng() * ids.length)] : null;
}

export function buildStopRound(gameId, stop, state, basicIndex, today, rng = Math.random) {
  const game = GAMES[gameId];
  let words = shuffle(eligibleWords(gameId, stop.words), rng);
  if (stop.type === 'boss') {
    const score = w => (state.progress[w.key] ? reviewScore(state.progress[w.key], today) : 0);
    words.sort((a, b) => score(b) - score(a));
  }
  words = words.slice(0, game.roundSize);
  const pool = shuffle([...basicIndex.values()], rng).slice(0, 60).concat(words);
  return { gameId, words: stop.type === 'boss' ? shuffle(words, rng) : words, pool, timeLimit: game.timeLimit, today };
}

// 처음 끝냈으면 true
export function finishStop(state, stop, { stars = 1, win = true } = {}) {
  if (stop.type === 'boss' && !win) return false;
  const rec = records(state), prev = rec[stop.key];
  rec[stop.key] = { stars: Math.max(prev?.stars || 0, stars) };
  return !prev;
}

export function openMapChest(state, stop, rng = Math.random) {
  if (stop?.type !== 'chest' || stop.status !== 'open' || records(state)[stop.key]) return null;
  records(state)[stop.key] = { stars: 0 };
  return grantMapChest(state, rng);
}

// 꾸미기 아이템 또는 별
export function grantMapChest(state, rng = Math.random) {
  const ch = state.profile.character, owned = ensureAvatar(state).owned[ch] || [];
  const items = itemsFor(ch).filter(i => !owned.includes(i.id) && i.unlockLevel <= currentLevel(state));
  if (items.length && rng() < ITEM_CHANCE) {
    const item = items[Math.floor(rng() * items.length)];
    owned.push(item.id);
    return { item };
  }
  state.stats.stars += CHEST_STARS;
  return { stars: CHEST_STARS };
}
