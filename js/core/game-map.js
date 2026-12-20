// 게임 지도: 한 단계에 모든 게임이 한 번씩 나오고, 보스를 이기면 다음 단계가 끝없이 열린다
import { GAMES, gameAvailability, eligibleWords, buildRound } from './games.js';
import { pickReviewWords, pickNewWords, reviewCandidates } from './progress.js';
import { shuffle } from './choices.js';
import { grantMapChest } from './map-stops.js';

// 같은 종류가 이어지지 않는 순서. 단계마다 시작점을 옮겨 새롭게 느껴지게 한다
const ORDER = ['A', 'B', 'C', 'O', 'H', 'D', 'T', 'R', 'L', 'J', 'F', 'U', 'P', 'N', 'G', 'V', 'M', 'Q', 'S', 'W'];
// 문법 게임(조동사·의문사·전치사)은 게임 지도 대신 문법 지도에서 한다
const CHEST_AFTER = [6, 13];
const GROWING = ['quiz', 'spell', 'listen', 'build']; // 단계가 오르면 문제 수가 느는 종류
const FIXED_SIZE = ['M']; // 글자판 크기가 정해져 있다
const MIN_WORDS = 4;

const records = state => state.stats.gameMap || (state.stats.gameMap = {});
const recordOf = (state, zone, key) => state.stats.gameMap?.[`${zone}:${key}`];

export const needStars = zone => (zone === 0 ? 1 : 2);

function zoneOrder(zone) {
  const at = (zone * 7) % ORDER.length;
  const r = [...ORDER.slice(at), ...ORDER.slice(0, at)];
  return ['E', ...r.slice(0, 8), 'K', ...r.slice(8), 'I'];
}

function buildZone(state, index, unlocked) {
  const levels = [], slots = [];
  let open = unlocked;
  zoneOrder(index).forEach((key, i) => {
    const rec = recordOf(state, index, key);
    const status = rec ? 'done' : open ? 'cur' : 'lock';
    const level = { key, zone: index, no: i + 1, status, stars: rec?.stars || 0, boss: key === 'I' };
    if (!rec) open = false;
    levels.push(level);
    slots.push(level);
    const c = CHEST_AFTER.indexOf(i + 1);
    if (c >= 0) {
      const chest = `chest${c + 1}`;
      slots.push({ type: 'chest', key: chest, zone: index, status: recordOf(state, index, chest) ? 'done' : open ? 'open' : 'lock' });
    }
  });
  return { index, levels, slots, done: levels.filter(l => l.status === 'done').length, cleared: levels.at(-1).status === 'done' };
}

// 지금 단계까지 + 잠긴 다음 단계 하나
export function buildGameMap(state) {
  const zones = [];
  do zones.push(buildZone(state, zones.length, true)); while (zones.at(-1).cleared);
  const zone = zones.length - 1;
  zones.push(buildZone(state, zones.length, false));
  return { zones, zone, current: zones[zone].levels.find(l => l.status === 'cur'), cleared: zones.reduce((n, z) => n + z.done, 0) };
}

export const findLevel = (map, zone, key) => map.zones[zone]?.levels.find(l => l.key === key) || null;

// 지금 이 게임을 할 수 있는지(말하기는 소리 낼 수 없는 곳이면 언제든 넘겨도 됨). learn: 단어를 더 배우면 됨, skip: 이 기기·단어장에서는 못 하니 넘겨도 됨
export function levelReady(key, state, basicIndex, today, { hasVoice = true, hasMic = true } = {}) {
  const enough = reviewCandidates(state, basicIndex).length >= MIN_WORDS;
  const av = gameAvailability(state, basicIndex, today, { hasVoice, hasMic });
  const { group, voice, mic } = GAMES[key];
  if ((group === 'learn' || group === 'event') && enough) return { ok: true };
  if (av[key].ok && group !== 'event') return mic ? { ok: true, skip: true } : { ok: true };
  const out = { ok: false, reason: group === 'event' ? '아직 배운 단어가 부족해' : av[key].reason };
  if (!(voice && !hasVoice) && !(mic && !hasMic) && av.E.ok) out.learn = true;
  if (enough) out.skip = true;
  return out;
}

export function buildLevelRound(key, zone, state, basicIndex, today, rng = Math.random) {
  const game = GAMES[key];
  const round = buildRound(key, state, basicIndex, today, rng);
  const review = n => eligibleWords(key, pickReviewWords(state, basicIndex, Infinity, today, { rng })).slice(0, n);
  if (game.group === 'event') round.words = shuffle(review(game.roundSize), rng);
  else if (game.group === 'learn') { if (!pickNewWords(state, basicIndex, 1, today, { bonus: true }).length) round.words = review(game.roundSize); }
  else if (GROWING.includes(game.group) && !FIXED_SIZE.includes(key) && !game.apart) round.words = review(game.roundSize + Math.min(zone, 2) * 2);
  round.pool = round.pool.concat(round.words);
  return round;
}

// cleared: 이번 판으로 통과했는지, first: 처음 통과, zoneUp: 다음 단계가 열림
export function finishLevel(state, zone, key, { stars = 1, win = false } = {}) {
  const boss = key === 'I', cleared = boss ? win : stars >= needStars(zone);
  const prev = recordOf(state, zone, key);
  if (cleared || prev) records(state)[`${zone}:${key}`] = { stars: Math.max(prev?.stars || 0, boss && !win ? 0 : stars) };
  const first = cleared && !prev;
  return { cleared, first, zoneUp: first && boss };
}

export function skipLevel(state, zone, key, ready) {
  if (!ready.skip || recordOf(state, zone, key)) return false;
  records(state)[`${zone}:${key}`] = { stars: 0 };
  return true;
}

export function openLevelChest(state, zone, chest, rng = Math.random) {
  if (chest?.type !== 'chest' || chest.status !== 'open' || recordOf(state, zone, chest.key)) return null;
  records(state)[`${zone}:${chest.key}`] = { stars: 0 };
  return grantMapChest(state, rng);
}
