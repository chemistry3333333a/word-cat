// 게임 지도: 한 단계는 12칸. 단계마다 주제가 있고, 보스를 이기면 다음 단계가 끝없이 열린다
import { GAMES, gameAvailability, eligibleWords, buildRound } from './games.js';
import { pickReviewWords, pickNewWords, reviewCandidates } from './progress.js';
import { shuffle } from './choices.js';
import { grantMapChest } from './map-stops.js';

// 지도에 나오는 게임. 문법 게임은 문법 지도에서, 훑기는 단어 지도·바로 시작에서 한다
const ORDER = ['A', 'B', 'C', 'O', 'H', 'D', 'T', 'R', 'L', 'J', 'F', 'U', 'P', 'N', 'G', 'V', 'M', 'Q', 'S', 'W', 'K'];
const FIRST = { name: '첫걸음', emoji: '🐾', keys: [] };
const FIRST_GAMES = ['A', 'B', 'L', 'C', 'O', 'D', 'R', 'J', 'T']; // 1단계는 쉬운 것부터 골고루
const THEMES = [
  { name: '듣기', emoji: '👂', keys: ['O', 'P', 'F', 'Q'] },
  { name: '스피드', emoji: '⚡', keys: ['B', 'D', 'J', 'G'] },
  { name: '철자', emoji: '✏️', keys: ['C', 'F', 'M'] },
  { name: '문장', emoji: '🧱', keys: ['R', 'H', 'S', 'Q'] },
  { name: '말하기', emoji: '🎤', keys: ['T', 'U', 'V', 'W'] },
  { name: '퀴즈', emoji: '⭐', keys: ['A', 'H', 'L', 'N'] },
];
export const SPECIALS = ['DT', 'DL']; // 단계마다 한 번, 가운데에 나오는 특별 사건: 읽기와 듣기를 번갈아
const MIDDLE = 9;            // 카드·특별 사건·보스를 뺀 게임 수
const SPECIAL_AFTER = 5;
const CHEST_AFTER = [4, 9];
const GROWING = ['quiz', 'spell', 'listen', 'build']; // 단계가 오르면 문제 수가 느는 종류
const FIXED_SIZE = ['M']; // 글자판 크기가 정해져 있다
const MIN_WORDS = 4;

const records = state => state.stats.gameMap || (state.stats.gameMap = {});
const recordOf = (state, zone, key) => state.stats.gameMap?.[`${zone}:${key}`];

// 10단계마다 왕 보스. 난이도는 5단계마다 하나씩 오른다(0~3)
export const KING_EVERY = 10;
export const isKingZone = zone => zone % KING_EVERY === KING_EVERY - 1;
export const kingNo = zone => Math.floor(zone / KING_EVERY) + 1;
export const tierOf = zone => Math.min(3, Math.floor(zone / 5));
// choices 보기를 몇 개 더, letters 섞인 글자를 몇 개 더, more 문제를 몇 개 더, bossTime 보스전 시간(초)
const TIERS = [
  { choices: 0, letters: 0, more: 0, bossTime: 90 },
  { choices: 1, letters: 1, more: 0, bossTime: 80 },
  { choices: 1, letters: 2, more: 2, bossTime: 70 },
  { choices: 2, letters: 3, more: 2, bossTime: 60 },
];
const KING_WORDS = 16, KING_TIME = 40; // 왕 보스는 문제가 많은 만큼 시간을 더 준다

export const needStars = zone => (zone === 0 ? 1 : 2);

export const themeOf = zone => (zone === 0 ? FIRST : THEMES[(zone - 1) % THEMES.length]);

// 주제 게임을 한 칸 걸러 놓고, 사이는 가장 오래 안 나온 게임으로 채운다. 같은 종류는 이어지지 않는다
const middles = [FIRST_GAMES];
function middleOf(zone) {
  for (let z = middles.length; z <= zone; z++) {
    const seen = key => middles.findLastIndex(m => m.includes(key));
    const { keys } = themeOf(z), rest = ORDER.filter(k => !keys.includes(k)).sort((a, b) => seen(a) - seen(b));
    const row = [];
    const groupAt = i => (i < 0 ? 'learn' : GAMES[row[i] || (i % 2 === 0 && keys[i / 2]) || 'I'].group);
    for (let i = 0; i < MIDDLE; i++) {
      row.push(i % 2 === 0 && keys[i / 2] ? keys[i / 2]
        : rest.splice(rest.findIndex(k => GAMES[k].group !== groupAt(i - 1) && GAMES[k].group !== groupAt(i + 1)), 1)[0]);
    }
    middles.push(row);
  }
  return middles[zone];
}

// 짝수 번째 단계는 듣기 탐정. 바로 옆 칸이 듣기 게임이거나 이미 읽기 탐정을 깬 단계면 읽기 탐정을 그대로 둔다
function specialOf(state, zone) {
  const besideListen = middleOf(zone).slice(SPECIAL_AFTER - 1, SPECIAL_AFTER + 1).some(k => GAMES[k].group === 'listen');
  return zone % 2 === 1 && !besideListen && !recordOf(state, zone, 'DT') ? 'DL' : 'DT';
}

function zoneOrder(state, zone) {
  const m = middleOf(zone);
  return ['E', ...m.slice(0, SPECIAL_AFTER), specialOf(state, zone), ...m.slice(SPECIAL_AFTER), 'I'];
}

// 예전 지도(한 단계 23칸)의 기록을 한 번만 옮긴다. 하던 단계는 깬 비율만큼 앞 칸을 통과한 것으로 둔다
const OLD_LEVELS = 22;
function moveOldRecords(state) {
  if (state.stats.mapVersion === 2) return;
  state.stats.mapVersion = 2;
  let z = 0;
  while (recordOf(state, z, 'I')) z += 1;
  const done = Object.keys(state.stats.gameMap || {}).filter(k => k.startsWith(`${z}:`) && !k.includes('chest')).length;
  if (!done) return;
  const now = zoneOrder(state, z).slice(0, -1), missing = now.filter(k => !recordOf(state, z, k));
  const owed = Math.round(done / OLD_LEVELS * now.length) - (now.length - missing.length);
  missing.slice(0, Math.max(0, owed)).forEach(k => { records(state)[`${z}:${k}`] = { stars: 0 }; });
}

function buildZone(state, index, unlocked) {
  const levels = [], slots = [];
  const beaten = !!recordOf(state, index, 'I'); // 보스를 이긴 단계는 안 해 본 칸이 있어도 완료다
  let open = unlocked;
  zoneOrder(state, index).forEach((key, i) => {
    const rec = recordOf(state, index, key);
    const status = rec || beaten ? 'done' : open ? 'cur' : 'lock';
    const level = { key, zone: index, no: i + 1, status, stars: rec?.stars || 0, boss: key === 'I', special: SPECIALS.includes(key), king: key === 'I' && isKingZone(index) };
    if (status !== 'done') open = false;
    levels.push(level);
    slots.push(level);
    const c = CHEST_AFTER.indexOf(i + 1);
    if (c >= 0) {
      const chest = `chest${c + 1}`;
      slots.push({ type: 'chest', key: chest, zone: index, status: recordOf(state, index, chest) ? 'done' : open ? 'open' : 'lock' });
    }
  });
  return { index, theme: themeOf(index), levels, slots, done: levels.filter(l => l.status === 'done').length, cleared: levels.at(-1).status === 'done' };
}

// 지금 단계까지 + 잠긴 다음 단계 하나
export function buildGameMap(state) {
  moveOldRecords(state);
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
  const game = GAMES[key], tier = TIERS[tierOf(zone)], king = key === 'I' && isKingZone(zone);
  const round = buildRound(key, state, basicIndex, today, rng);
  const review = n => eligibleWords(key, pickReviewWords(state, basicIndex, Infinity, today, { rng })).slice(0, n);
  if (game.group === 'event') {
    round.words = shuffle(review(king ? KING_WORDS : game.roundSize), rng);
    round.timeLimit = tier.bossTime + (king ? KING_TIME : 0);
    round.king = king;
  }
  else if (game.group === 'learn') { if (!pickNewWords(state, basicIndex, 1, today, { bonus: true }).length) round.words = review(game.roundSize); }
  else if (GROWING.includes(game.group) && !FIXED_SIZE.includes(key) && !game.apart) round.words = review(game.roundSize + Math.min(zone, 2) * 2 + tier.more);
  round.extraChoices = tier.choices;
  round.extraLetters = tier.letters;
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
