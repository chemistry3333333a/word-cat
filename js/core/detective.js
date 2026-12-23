// 고양이 탐정(읽기 DT, 듣기 DL): 용의자와 영어 단서를 그때그때 만들어 사건이 끝없이 나온다
// 단서를 모두 읽어야만 찾는 사람이 한 명으로 좁혀진다(남는 단서 없음). 기록은 단어장과 따로 stats.detective에 남긴다
import { shuffle } from './choices.js';

const GIRLS = ['Amy', 'Mia', 'Kate', 'Lucy', 'Jane', 'Sora'];
const BOYS = ['Tom', 'Ben', 'Jack', 'Leo', 'Sam', 'Minho'];
const CLOSED = new Set(['Jane', 'Tom', 'Ben', 'Jack', 'Sam']); // 우리말로 읽을 때 받침이 있는 이름
const COLORS = { red: '빨간', blue: '파란', green: '초록', yellow: '노란' };
const HAIR = { black: '검은', brown: '갈색', blond: '금발' };
export const HOLDS = { book: ['a book', '책을', '📕'], bag: ['a bag', '가방을', '👜'], ball: ['a ball', '공을', '⚽'], balloon: ['a balloon', '풍선을', '🎈'], umbrella: ['an umbrella', '우산을', '🌂'], apple: ['an apple', '사과를', '🍎'], bear: ['a teddy bear', '곰 인형을', '🧸'], flower: ['a flower', '꽃을', '🌷'] };

// 사건의 종류. 찾는 사람이 저마다 다르다. topic: 우리말 주어, win/miss: 찾았을 때와 놓쳤을 때 그 사람이 하는 말
export const CASE_KINDS = {
  thief: { name: '범인 찾기', en: 'The thief', ko: '범인', topic: '범인은', win: 'Oh no! You found me!', miss: 'Ha ha! You missed me!' },
  prank: { name: '말썽꾸러기 찾기', en: 'The troublemaker', ko: '말썽꾸러기', topic: '말썽꾸러기는', win: "I'm sorry! It was me.", miss: 'Hee hee! It was me!' },
  hero: { name: '영웅 찾기', en: 'The hero', ko: '영웅', topic: '영웅은', win: 'Yes, it was me!', miss: 'It was me! Look again.' },
  secret: { name: '비밀 친구 찾기', en: 'The secret friend', ko: '비밀 친구', topic: '비밀 친구는', win: 'Surprise! It was me!', miss: 'It was me! Did you know?' },
  owner: { name: '주인 찾기', en: 'The owner', ko: '주인', topic: '주인은', win: "Thank you! It's mine!", miss: "Wait! It's mine!" },
  meet: { name: '새 친구 찾기', en: 'My new friend', ko: '새 친구', topic: '새 친구는', win: 'Hi! Nice to meet you!', miss: "Hello! I'm over here!" },
  winner: { name: '우승자 찾기', en: 'The winner', ko: '우승자', topic: '우승자는', win: 'Yes! I won!', miss: 'I won! Look at my prize!' },
};

// 종류|영어|우리말|그림. 주인 찾기의 물건은 용의자가 들거나 입는 것(책·가방·공·안경…)과 겹치지 않게
export const STORIES = `
  thief|Someone took the birthday cake from the kitchen!|누군가 부엌에서 생일 케이크를 가져갔어!|🎂
  thief|Someone took my fish from the table!|누군가 식탁에서 내 생선을 가져갔어!|🐟
  thief|Someone took the gold key from the old house!|누군가 낡은 집에서 황금 열쇠를 가져갔어!|🗝️
  thief|Someone took the cookies from the classroom!|누군가 교실에서 쿠키를 가져갔어!|🍪
  thief|Someone took the robot from the toy store!|누군가 장난감 가게에서 로봇을 가져갔어!|🤖
  thief|Someone took the camera from the museum!|누군가 박물관에서 카메라를 가져갔어!|📷
  thief|Someone took the guitar from the music room!|누군가 음악실에서 기타를 가져갔어!|🎸
  thief|Someone took the ring from the jewelry box!|누군가 보석함에서 반지를 가져갔어!|💍
  thief|Someone took the crown from the castle!|누군가 성에서 왕관을 가져갔어!|👑
  thief|Someone took the map from the library!|누군가 도서관에서 지도를 가져갔어!|🗺️
  thief|Someone took the pizza from the picnic!|누군가 소풍 자리에서 피자를 가져갔어!|🍕
  thief|Someone took the trophy from the gym!|누군가 체육관에서 트로피를 가져갔어!|🏆
  prank|Someone broke the window!|누군가 창문을 깼어!|🪟
  prank|Someone painted the wall pink!|누군가 벽을 분홍색으로 칠했어!|🎨
  prank|Someone ate my sandwich!|누군가 내 샌드위치를 먹었어!|🥪
  prank|Someone hid the teacher's chair!|누군가 선생님 의자를 숨겼어!|🪑
  prank|Someone woke the baby!|누군가 아기를 깨웠어!|👶
  prank|Someone spilled juice on the floor!|누군가 바닥에 주스를 쏟았어!|🧃
  hero|Someone saved a cat from the tree!|누군가 나무 위의 고양이를 구했어!|🐱
  hero|Someone found the lost puppy!|누군가 잃어버린 강아지를 찾아 줬어!|🐶
  hero|Someone put out the fire!|누군가 불을 껐어!|🧯
  hero|Someone cleaned the whole park!|누군가 공원을 모두 청소했어!|🌳
  hero|Someone helped an old man cross the street!|누군가 할아버지가 길을 건너게 도와드렸어!|🚦
  hero|Someone fixed the school bus!|누군가 학교 버스를 고쳤어!|🚌
  secret|Someone left a gift on my desk!|누군가 내 책상에 선물을 두고 갔어!|🎁
  secret|Someone sent me a letter!|누군가 나에게 편지를 보냈어!|💌
  secret|Someone made a birthday card for me!|누군가 나에게 생일 카드를 만들어 줬어!|🖍️
  secret|Someone put candy in my pocket!|누군가 내 주머니에 사탕을 넣어 뒀어!|🍬
  secret|Someone wrote a song for me!|누군가 나를 위해 노래를 만들었어!|🎶
  secret|Someone made hot soup for me!|누군가 나에게 따뜻한 수프를 만들어 줬어!|🍲
  owner|Someone left a phone on the bus!|누군가 버스에 휴대폰을 두고 내렸어!|📱
  owner|Someone left a wallet at the store!|누군가 가게에 지갑을 두고 갔어!|👛
  owner|Someone left a watch at the pool!|누군가 수영장에 시계를 두고 갔어!|⌚
  owner|Someone left a jacket in the classroom!|누군가 교실에 재킷을 두고 갔어!|🧥
  owner|Someone left a skateboard in the park!|누군가 공원에 스케이트보드를 두고 갔어!|🛹
  owner|Someone left a violin on the train!|누군가 기차에 바이올린을 두고 내렸어!|🎻
  meet|My new friend is at the airport!|새 친구가 공항에 와 있어!|✈️
  meet|My new friend is waiting at the station!|새 친구가 역에서 기다리고 있어!|🚉
  meet|My new friend came to my party!|새 친구가 내 파티에 왔어!|🥳
  meet|My new friend is in the gym!|새 친구가 체육관에 있어!|🏀
  meet|My new friend is at the zoo!|새 친구가 동물원에 있어!|🦁
  meet|My new friend is waiting at the beach!|새 친구가 바닷가에서 기다리고 있어!|🏖️
  winner|Someone won the race!|누군가 달리기 대회에서 우승했어!|🏁
  winner|Someone won the spelling contest!|누군가 철자 대회에서 우승했어!|🔤
  winner|Someone won the dance contest!|누군가 춤 대회에서 우승했어!|💃
  winner|Someone won the cooking contest!|누군가 요리 대회에서 우승했어!|🍳
  winner|Someone won the chess game!|누군가 체스 경기에서 이겼어!|♟️
  winner|Someone won the drawing contest!|누군가 그림 대회에서 우승했어!|🖼️
`.trim().split('\n').map(l => { const [kind, en, ko, emoji] = l.trim().split('|'); return { kind, en, ko, emoji }; });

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

// 찾는 사람 t에게 맞는 단서들. en은 주어를 뺀 문장, test는 그 단서에 맞는 사람인지
function cluesFor(t, all, level, role) {
  const out = [];
  const add = (kind, en, ko, test, person) => out.push({ kind, tail: en, ko: `${role.topic} ${ko}`, test, ...(person ? { subject: person, ko } : {}) });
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
  for (const k of new Set(all.map(s => s.hold))) if (k && beside(t, all, o => o.hold === k)) add('neighbor', `has ${HOLDS[k][0]}.`, `${role.ko} 옆에 있는 사람이 ${HOLDS[k][1]} 가지고 있어.`, (s, list) => beside(s, list, o => o.hold === k), `The person next to ${role.en[0].toLowerCase()}${role.en.slice(1)}`);
  return out;
}

export const fits = (clue, s, all) => clue.test(s, all);
const narrow = (clues, all) => all.filter(s => clues.every(k => k.test(s, all)));
// 같은 이야기를 두 번 하는 단서는 함께 쓰지 않는다
const FAMILY = { hat: 'hat', hatColor: 'hat', noHat: 'hat', but: 'hat', either: 'wear', glasses: 'wear', noGlasses: 'wear', hold: 'hold', noHold: 'hold', both: 'hold', next: 'spot', between: 'spot', neighbor: 'spot', taller: 'tall', tallest: 'tall', shorter: 'short', shortest: 'short' };
const family = k => FAMILY[k.kind] || k.kind;

function chooseClues(t, all, level, rng, role) {
  const pool = shuffle(cluesFor(t, all, level, role), rng);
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
  const role = CASE_KINDS[story.kind];
  for (;;) {
    const suspects = makeSuspects(level + 3, rng), target = one(suspects, rng);
    const clues = chooseClues(target, suspects, level, rng, role);
    if (!clues) continue;
    // 남자인지 여자인지 알려 준 다음부터만 He/She로 부른다
    let who = role.en;
    const told = shuffle(clues, rng).map(({ tail, subject, ...k }) => {
      const en = `${subject || who} ${tail}`;
      if (k.kind === 'gender') who = target.girl ? 'She' : 'He';
      return { ...k, en };
    });
    return { key: `case:${story.en}`, level, role, suspects, target, clues: told, emoji: story.emoji, en: story.en, storyKo: story.ko, ko: [`${role.topic} ${target.name}`] };
  }
}

const LEVEL_AT = [0, 4, 12]; // 이만큼 점수가 쌓이면 다음 난이도
const RANKS = [[0, '새내기 탐정'], [8, '꼬마 탐정'], [24, '동네 명탐정'], [60, '전설의 명탐정']];

// points: 읽기 점수, heard: 듣기 점수(난이도는 따로 오른다), solved: 둘을 합친 해결 수, recent: 최근에 나온 사건(오래된 것부터)
const recordOf = state => state.stats.detective || { points: 0, solved: 0 };
export const detectiveLevel = (state, listen = false) => LEVEL_AT.filter(p => (recordOf(state)[listen ? 'heard' : 'points'] || 0) >= p).length;
export function detectiveRank(state) {
  const { solved } = recordOf(state);
  const i = RANKS.findLastIndex(([at]) => solved >= at);
  return { name: RANKS[i][1], solved, next: RANKS[i + 1] ? RANKS[i + 1][0] - solved : 0 };
}

// 한 판에는 서로 다른 종류의 사건을, 종류마다 가장 오래 안 나온 이야기로 고른다
export function pickCases(state, n, rng = Math.random, listen = false) {
  const recent = recordOf(state).recent || [], level = detectiveLevel(state, listen);
  const seen = story => recent.indexOf(`case:${story.en}`);
  return shuffle(Object.keys(CASE_KINDS), rng).slice(0, n)
    .map(kind => shuffle(STORIES.filter(x => x.kind === kind), rng).sort((a, b) => seen(a) - seen(b))[0])
    .map(story => makeCase(level, rng, story));
}

// 힌트 없이 한 번에 찾으면 +1, 놓치면 -1. 해결한 사건 수로 계급이 오른다
export function recordCases(state, answers, listen = false) {
  const r = (state.stats.detective ||= { points: 0, solved: 0 }), score = listen ? 'heard' : 'points';
  for (const a of answers) {
    if (a.correct) r.solved += 1;
    if (!a.hint) r[score] = Math.max(0, (r[score] || 0) + (a.correct ? 1 : -1));
    r.recent = (r.recent || []).filter(k => k !== a.key).concat(a.key);
  }
}
