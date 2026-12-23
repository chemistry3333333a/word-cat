// 고양이 탐정: 용의자와 영어 단서를 그때그때 만들어 사건이 끝없이 나온다
// 단서를 모두 읽어야만 범인이 한 명으로 좁혀진다(남는 단서 없음). 기록은 단어장과 따로 stats.detective에 남긴다
import { shuffle } from './choices.js';

const GIRLS = ['Amy', 'Mia', 'Kate', 'Lucy', 'Jane', 'Sora'];
const BOYS = ['Tom', 'Ben', 'Jack', 'Leo', 'Sam', 'Minho'];
const CLOSED = new Set(['Jane', 'Tom', 'Ben', 'Jack', 'Sam']); // 우리말로 읽을 때 받침이 있는 이름
const COLORS = { red: '빨간', blue: '파란', green: '초록', yellow: '노란' };
const HAIR = { black: '검은', brown: '갈색', blond: '금발' };
export const HOLDS = { book: ['a book', '책을', '📕'], bag: ['a bag', '가방을', '👜'], ball: ['a ball', '공을', '⚽'], balloon: ['a balloon', '풍선을', '🎈'], umbrella: ['an umbrella', '우산을', '🌂'] };

// [무엇, 어디서, 우리말, 그림]
const STORIES = [
  ['the birthday cake', 'from the kitchen', '누군가 부엌에서 생일 케이크를 가져갔어!', '🎂'],
  ['my fish', 'from the table', '누군가 식탁에서 내 생선을 가져갔어!', '🐟'],
  ['the gold key', 'from the old house', '누군가 낡은 집에서 황금 열쇠를 가져갔어!', '🗝️'],
  ['the cookies', 'from the classroom', '누군가 교실에서 쿠키를 가져갔어!', '🍪'],
  ['the robot', 'from the toy store', '누군가 장난감 가게에서 로봇을 가져갔어!', '🤖'],
  ['the camera', 'from the museum', '누군가 박물관에서 카메라를 가져갔어!', '📷'],
  ['the guitar', 'from the music room', '누군가 음악실에서 기타를 가져갔어!', '🎸'],
  ['the ring', 'from the jewelry box', '누군가 보석함에서 반지를 가져갔어!', '💍'],
  ['the crown', 'from the castle', '누군가 성에서 왕관을 가져갔어!', '👑'],
  ['the map', 'from the library', '누군가 도서관에서 지도를 가져갔어!', '🗺️'],
  ['the pizza', 'from the picnic', '누군가 소풍 자리에서 피자를 가져갔어!', '🍕'],
  ['the trophy', 'from the gym', '누군가 체육관에서 트로피를 가져갔어!', '🏆'],
];

// 난이도마다 새로 나오는 단서. 2: 아닌 것·자리, 3: 비교·또는·옆 사람
export const HARD_KINDS = { 2: ['noHat', 'noGlasses', 'noHold', 'next', 'between', 'both'], 3: ['taller', 'shorter', 'tallest', 'shortest', 'either', 'but', 'neighbor'] };

const one = (list, rng) => list[Math.floor(rng() * list.length)];

function makeSuspects(n, rng) {
  const girls = Math.floor(n / 2) + (n % 2 && rng() < 0.5 ? 1 : 0);
  const heights = shuffle(Array.from({ length: n }, (_, i) => i), rng);
  const names = shuffle(GIRLS, rng).slice(0, girls).map(name => ({ name, girl: true })).concat(shuffle(BOYS, rng).slice(0, n - girls).map(name => ({ name, girl: false })));
  return shuffle(names, rng).map((who, i) => ({
    ...who, at: i, height: heights[i],
    shirt: one(Object.keys(COLORS), rng), hair: one(Object.keys(HAIR), rng), long: who.girl && rng() < 0.6,
    hat: rng() < 0.5 ? one(Object.keys(COLORS), rng) : null, glasses: rng() < 0.5,
    hold: rng() < 0.75 ? one(Object.keys(HOLDS), rng) : null,
  }));
}

const beside = (s, all, test) => all.some(o => Math.abs(o.at - s.at) === 1 && test(o));

// 범인 t에게 맞는 단서들. en은 주어를 뺀 문장, test는 그 단서에 맞는 사람인지
function cluesFor(t, all, level) {
  const out = [];
  const add = (kind, en, ko, test, person) => out.push({ kind, tail: en, ko: `범인은 ${ko}`, test, ...(person ? { subject: person, ko } : {}) });
  add('gender', `is a ${t.girl ? 'girl' : 'boy'}.`, `${t.girl ? '여자' : '남자'}아이야.`, s => s.girl === t.girl);
  add('shirt', `is wearing a ${t.shirt} shirt.`, `${COLORS[t.shirt]} 셔츠를 입고 있어.`, s => s.shirt === t.shirt);
  add('hair', `has ${t.hair} hair.`, `${HAIR[t.hair]} 머리야.`, s => s.hair === t.hair);
  if (t.long) add('long', 'has long hair.', '머리가 길어.', s => s.long);
  if (t.hat) {
    add('hat', 'is wearing a hat.', '모자를 쓰고 있어.', s => !!s.hat);
    add('hatColor', `is wearing a ${t.hat} hat.`, `${COLORS[t.hat]} 모자를 쓰고 있어.`, s => s.hat === t.hat);
  }
  if (t.glasses) add('glasses', 'is wearing glasses.', '안경을 쓰고 있어.', s => s.glasses);
  if (t.hold) add('hold', `has ${HOLDS[t.hold][0]}.`, `${HOLDS[t.hold][1]} 가지고 있어.`, s => s.hold === t.hold);
  if (level < 2) return out;

  if (!t.hat) add('noHat', 'is not wearing a hat.', '모자를 쓰고 있지 않아.', s => !s.hat);
  if (!t.glasses) add('noGlasses', 'is not wearing glasses.', '안경을 쓰고 있지 않아.', s => !s.glasses);
  for (const k of new Set(all.map(s => s.hold))) if (k && k !== t.hold) add('noHold', `does not have ${HOLDS[k][0]}.`, `${HOLDS[k][1]} 가지고 있지 않아.`, s => s.hold !== k);
  for (const o of all) if (Math.abs(o.at - t.at) === 1) add('next', `is standing next to ${o.name}.`, `${o.name} 옆에 서 있어.`, s => Math.abs(o.at - s.at) === 1);
  // 사이에 두 사람이 있을 때만(한 명뿐이면 바로 답이 된다)
  for (const a of all) for (const b of all) if (b.at - a.at === 3 && t.at > a.at && t.at < b.at) add('between', `is standing between ${a.name} and ${b.name}.`, `${a.name}${CLOSED.has(a.name) ? '과' : '와'} ${b.name} 사이에 서 있어.`, s => s.at > a.at && s.at < b.at);
  if (t.hold) add('both', `has ${t.hair} hair and ${HOLDS[t.hold][0]}.`, `${HAIR[t.hair]} 머리이고 ${HOLDS[t.hold][1]} 가지고 있어.`, s => s.hair === t.hair && s.hold === t.hold);
  if (level < 3) return out;

  for (const o of all) {
    if (t.height > o.height) add('taller', `is taller than ${o.name}.`, `${o.name}보다 키가 커.`, s => s.height > o.height);
    if (t.height < o.height) add('shorter', `is shorter than ${o.name}.`, `${o.name}보다 키가 작아.`, s => s.height < o.height);
  }
  const top = all.length - 1;
  if (t.height !== top) add('tallest', 'is not the tallest.', '키가 가장 큰 사람이 아니야.', s => s.height !== top);
  if (t.height !== 0) add('shortest', 'is not the shortest.', '키가 가장 작은 사람이 아니야.', s => s.height !== 0);
  if (!!t.hat !== t.glasses) add('either', 'is wearing a hat or glasses, but not both.', '모자나 안경 중 하나만 쓰고 있어.', s => !!s.hat !== s.glasses);
  if (!t.hat) add('but', `has ${t.hair} hair, but is not wearing a hat.`, `${HAIR[t.hair]} 머리이지만 모자는 쓰고 있지 않아.`, s => s.hair === t.hair && !s.hat);
  for (const k of new Set(all.map(s => s.hold))) if (k && beside(t, all, o => o.hold === k)) add('neighbor', `has ${HOLDS[k][0]}.`, `범인 옆에 있는 사람이 ${HOLDS[k][1]} 가지고 있어.`, (s, list) => beside(s, list, o => o.hold === k), 'The person next to the thief');
  return out;
}

export const fits = (clue, s, all) => clue.test(s, all);
const narrow = (clues, all) => all.filter(s => clues.every(k => k.test(s, all)));
// 같은 이야기를 두 번 하는 단서는 함께 쓰지 않는다
const FAMILY = { hat: 'hat', hatColor: 'hat', noHat: 'hat', but: 'hat', either: 'wear', glasses: 'wear', noGlasses: 'wear', hold: 'hold', noHold: 'hold', both: 'hold', next: 'spot', between: 'spot', neighbor: 'spot', taller: 'tall', tallest: 'tall', shorter: 'short', shortest: 'short' };
const family = k => FAMILY[k.kind] || k.kind;

function chooseClues(t, all, level, rng) {
  const pool = shuffle(cluesFor(t, all, level), rng);
  const hard = HARD_KINDS[level];
  // 이번 난이도의 새 단서를 하나는 꼭 넣는다
  const picked = hard ? shuffle(hard, rng).map(kind => pool.find(k => k.kind === kind)).filter(Boolean).slice(0, 1) : [];
  if (hard && !picked.length) return null;
  // 자리 단서는 혼자서 두 명까지 좁히므로 두 개면 된다
  const wanted = level === 1 || ['next', 'between'].includes(picked[0].kind) ? 2 : 3;
  let left = narrow(picked, all);
  for (const k of pool) {
    if (left.length <= 1 || picked.length >= 4) break;
    if (picked.some(p => family(p) === family(k))) continue;
    const next = left.filter(s => k.test(s, all));
    if (next.length === left.length || (next.length === 1 && picked.length + 1 < wanted)) continue;
    picked.push(k);
    left = next;
  }
  const needed = picked.every(k => narrow(picked.filter(p => p !== k), all).length > 1);
  return left.length === 1 && picked.length >= wanted && needed ? picked : null;
}

export function makeCase(level, rng = Math.random, story = one(STORIES, rng)) {
  for (;;) {
    const suspects = makeSuspects(level + 3, rng), thief = one(suspects, rng);
    const clues = chooseClues(thief, suspects, level, rng);
    if (!clues) continue;
    // 남자인지 여자인지 알려 준 다음부터만 He/She로 부른다
    let who = 'The thief';
    const told = shuffle(clues, rng).map(({ tail, subject, ...k }) => {
      const en = `${subject || who} ${tail}`;
      if (k.kind === 'gender') who = thief.girl ? 'She' : 'He';
      return { ...k, en };
    });
    const en = `Someone took ${story[0]} ${story[1]}!`;
    return { key: `case:${story[0]}`, level, suspects, thief, clues: told, emoji: story[3], en, storyKo: story[2], ko: [`범인은 ${thief.name}`] };
  }
}

const LEVEL_AT = [0, 4, 12]; // 이만큼 점수가 쌓이면 다음 난이도
const RANKS = [[0, '새내기 탐정'], [8, '꼬마 탐정'], [24, '동네 명탐정'], [60, '전설의 명탐정']];

const recordOf = state => state.stats.detective || { points: 0, solved: 0 };
export const detectiveLevel = state => LEVEL_AT.filter(p => recordOf(state).points >= p).length;
export function detectiveRank(state) {
  const { solved } = recordOf(state);
  const i = RANKS.findLastIndex(([at]) => solved >= at);
  return { name: RANKS[i][1], solved, next: RANKS[i + 1] ? RANKS[i + 1][0] - solved : 0 };
}

export const pickCases = (state, n, rng = Math.random) => shuffle(STORIES, rng).slice(0, n).map(s => makeCase(detectiveLevel(state), rng, s));

// 힌트 없이 한 번에 잡으면 +1, 놓치면 -1. 해결한 사건 수로 계급이 오른다
export function recordCases(state, answers) {
  const r = (state.stats.detective ||= { points: 0, solved: 0 });
  for (const a of answers) {
    if (a.correct) r.solved += 1;
    if (!a.hint) r.points = Math.max(0, r.points + (a.correct ? 1 : -1));
  }
}
