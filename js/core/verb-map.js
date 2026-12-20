// 동사 지도: 구역마다 동사 10개. 카드 → 뜻 → 3단 변화를 다섯 개씩, 이어서 문장과 비슷한 동사, 보스
import { shuffle } from './choices.js';
import { grantMapChest } from './map-stops.js';
import { VERB_ZONES, VERBS } from './verb-data.js';

// group: 게임 색, icon: 지도 그림
export const VERB_GAMES = {
  VC: { id: 'VC', name: '동사 카드', group: 'learn', icon: 'E', about: '세 가지 모양을 소리 내어 익혀' },
  VM: { id: 'VM', name: '동사 뜻', group: 'quiz', icon: 'A', about: '동사와 뜻을 짝지어' },
  VF: { id: 'VF', name: '3단 변화', group: 'spell', icon: 'C', about: 'go – went – gone처럼 채워' },
  VS: { id: 'VS', name: '문장 속 동사', group: 'build', icon: 'H', about: '문장에 맞는 모양을 골라' },
  VP: { id: 'VP', name: '비슷한 동사', group: 'listen', icon: 'J', about: '헷갈리는 동사를 구별해' },
  VB: { id: 'VB', name: '동사 보스', group: 'event', icon: 'I', about: '이 구역의 문제가 모두 나와' },
};
export const LEVELS = [
  { key: 'c1', game: 'VC', half: 0 }, { key: 'm1', game: 'VM', half: 0 }, { key: 'f1', game: 'VF', half: 0 },
  { key: 'c2', game: 'VC', half: 1 }, { key: 'm2', game: 'VM', half: 1 }, { key: 'f2', game: 'VF', half: 1 },
  { key: 's1', game: 'VS', which: 0 }, { key: 'p', game: 'VP' }, { key: 's2', game: 'VS', which: 1 },
  { key: 'boss', game: 'VB' },
];
const CHEST_AFTER = 6;
const BOSS_SIZE = 10;

const recordOf = (state, zone, key) => state.stats.verbMap?.[`${zone}:${key}`];
const save = (state, zone, key, rec) => { (state.stats.verbMap ||= {})[`${zone}:${key}`] = rec; };
export const verbNeed = key => (LEVELS.find(l => l.key === key).game === 'VC' ? 1 : 2);

export function buildVerbMap(state) {
  let open = true;
  const zones = VERB_ZONES.map(({ title }, zone) => {
    const slots = [];
    const levels = LEVELS.map((l, i) => {
      const rec = recordOf(state, zone, l.key);
      const level = { ...l, zone, no: i + 1, boss: l.game === 'VB', stars: rec?.stars || 0, status: rec ? 'done' : open ? 'cur' : 'lock' };
      if (!rec) open = false;
      slots.push(level);
      if (i + 1 === CHEST_AFTER) slots.push({ type: 'chest', key: 'chest', zone, status: recordOf(state, zone, 'chest') ? 'done' : open ? 'open' : 'lock' });
      return level;
    });
    return { index: zone, title, levels, slots, done: levels.filter(l => l.status === 'done').length, cleared: levels.every(l => l.status === 'done') };
  });
  const current = zones.flatMap(z => z.levels).find(l => l.status === 'cur') || null;
  return { zones, current, zone: current ? current.zone : zones.length - 1, finished: !current };
}
export const findVerbLevel = (map, zone, key) => map.zones[zone]?.levels.find(l => l.key === key) || null;

export function finishVerbLevel(state, zone, key, { stars = 1, win = false } = {}) {
  const boss = key === 'boss', cleared = boss ? win : stars >= verbNeed(key);
  const prev = recordOf(state, zone, key);
  if (cleared) save(state, zone, key, { stars: Math.max(prev?.stars || 0, stars) });
  const first = cleared && !prev;
  return { cleared, first, zoneUp: first && boss };
}

export function skipVerbLevel(state, zone, key) {
  const l = findVerbLevel(buildVerbMap(state), zone, key);
  if (!l || l.boss || l.status !== 'cur') return false;
  save(state, zone, key, { stars: 0 });
  return true;
}

export function openVerbChest(state, zone, rng = Math.random) {
  if (buildVerbMap(state).zones[zone]?.slots.find(s => s.type)?.status !== 'open') return null;
  save(state, zone, 'chest', { stars: 0 });
  return grantMapChest(state, rng);
}

export function recordVerbs(state, answers) {
  const all = (state.stats.verbs ||= {});
  for (const a of answers) {
    const r = (all[a.key] ||= { right: 0, wrong: 0 });
    r[a.correct ? 'right' : 'wrong'] += 1;
  }
}

/* ---------- 문제 만들기 ---------- */
export const isRight = (q, option) => option === q.answer;

// 뜻이 비슷해 보기로 함께 나오면 안 되는 동사
const NEAR = ['say tell speak', 'see watch', 'bring take carry', 'hold catch have keep get take', 'close shut', 'leave go', 'put set', 'drop fall', 'move shake', 'fly rise', 'say sing'].map(s => s.split(' '));
const near = (a, b) => NEAR.some(g => g.includes(a) && g.includes(b));
const take = (list, n, rng) => shuffle(list, rng).slice(0, n);

function meaning(v, toKo, rng) {
  const f = toKo ? 'ko' : 'en';
  const others = take(VERBS.filter(x => x !== v && !near(x.en, v.en)), 3, rng);
  return { key: v.en, type: 'meaning', sub: toKo ? '이 동사의 뜻은?' : '이 뜻의 동사는?', word: toKo ? v.en : v.ko, speak: toKo, answer: v[f], options: shuffle([v, ...others], rng).map(x => x[f]), note: `${v.en} = ${v.ko}`, say: v.en };
}

// 아이들이 자주 하는 실수: goed, studyed, stoped
function slips(v) {
  const out = [/e$/.test(v.en) ? `${v.en}d` : `${v.en}ed`];
  const twice = `${v.ing.slice(0, -3)}ed`; // cutting → cutted
  if (twice.length === v.en.length + 3 && twice !== v.past) out.unshift(twice);
  if (/[^aeiou]y$/.test(v.en)) out.push(`${v.en.slice(0, -1)}yed`, `${v.en.slice(0, -1)}ied`);
  return out;
}
const wrongForms = (v, answer, first, rng) => [...new Set([...first, ...shuffle([v.en, v.s, v.ing, v.past, v.pp, ...slips(v)], rng)])]
  .filter(x => x !== answer && !v.ppAlso.includes(x));

export const trio = v => `${v.en} – ${v.past} – ${v.pp}`;
// read의 과거형은 '레드'로 읽는다
const sound = v => (v.en === 'read' ? ['read', 'red', 'red'] : [v.en, v.past, v.pp]);
export const sayTrio = v => sound(v).join(', ');
function form(v, which, rng) {
  const answer = v[which];
  const first = [slips(v)[0], which === 'past' ? v.pp : v.past, v.ing];
  return {
    key: v.en, type: 'forms', sub: which === 'past' ? '과거형은? (지난 일)' : '과거분사는? (have와 함께)', ko: v.ko,
    forms: which === 'past' ? [v.en, null, null] : [v.en, v.past, null],
    answer, options: shuffle([answer, ...wrongForms(v, answer, first, rng).slice(0, 3)], rng), note: trio(v), say: which === 'past' ? sound(v)[1] : sayTrio(v),
  };
}

const WHY = {
  past: '지난 일이니까 과거형',
  s: '한 사람이나 하나가 지금·늘 하는 일이라 끝에 s',
  b: '이런 말 뒤나 부탁할 때는 원래 모양',
  p: 'have·has와 함께라서 과거분사',
};
function sentence(v, which, rng) {
  const s = v.sentences[which];
  const first = s.kind === 'past' ? [v.en, v.pp, v.s] : s.kind === 's' ? [v.en, v.ing, v.past] : s.kind === 'b' ? [v.past, v.s, v.ing] : [v.past, v.en, v.ing];
  return { key: v.en, type: 'sentence', sub: `${v.en} (${v.ko})`, before: s.before, after: s.after, ko: s.ko, answer: s.answer, options: shuffle([s.answer, ...wrongForms(v, s.answer, first, rng).slice(0, 3)], rng), note: `${s.answer}: ${WHY[s.kind]}`, say: s.full };
}

function pair(zone, item, rng) {
  const { verbs } = VERB_ZONES[zone].pair;
  return { key: item.verb, type: 'pair', sub: verbs.map(v => v.en).join(' / '), before: item.before, after: item.after, ko: item.ko, answer: item.answer, options: shuffle(item.options, rng), note: `${item.verb}: ${verbs.find(v => v.en === item.verb).feel}`, say: item.full };
}
// 정답이 어느 동사인지 (studied → study)
const STEMS = { saw: 'see', heard: 'hear', made: 'make', did: 'do', does: 'do', came: 'come', went: 'go', said: 'say', told: 'tell', spoke: 'speak', studied: 'study', studies: 'study', brought: 'bring', took: 'take', lent: 'lend', wore: 'wear', wearing: 'wear', 'putting on': 'put on', found: 'find', finding: 'find', 'looking for': 'look for', 'looked for': 'look for' };
const pairItems = zone => VERB_ZONES[zone].pair.items.map(i => {
  const a = i.answer.toLowerCase(), list = VERB_ZONES[zone].pair.verbs.map(v => v.en);
  return { ...i, verb: STEMS[a] || list.find(v => a === v) || list.find(v => a.startsWith(v)) };
});

export function buildVerbRound(state, zone, key, rng = Math.random) {
  const level = LEVELS.find(l => l.key === key), z = VERB_ZONES[zone];
  const half = z.verbs.slice(level.half * 5, level.half * 5 + 5);
  const base = { gameId: level.game, zone, key, title: z.title, tip: z.tip, pair: z.pair };
  switch (level.game) {
    case 'VC': return { ...base, verbs: half };
    case 'VM': {
      const first = shuffle(half, rng), again = shuffle(half, rng);
      return { ...base, questions: [...first.map(v => meaning(v, true, rng)), ...again.map(v => meaning(v, false, rng))] };
    }
    case 'VF': return { ...base, questions: shuffle(half, rng).flatMap(v => [form(v, 'past', rng), form(v, 'pp', rng)]) };
    case 'VS': return { ...base, questions: shuffle(z.verbs, rng).map(v => sentence(v, level.which, rng)) };
    case 'VP': return { ...base, questions: shuffle(pairItems(zone), rng).map(i => pair(zone, i, rng)) };
    default: {
      const wrong = v => state.stats.verbs?.[v.en]?.wrong || 0;
      const picked = shuffle(z.verbs, rng).sort((a, b) => wrong(b) - wrong(a)).slice(0, BOSS_SIZE - 2);
      const qs = picked.map((v, i) => (i % 2 ? sentence(v, i % 4 === 1 ? 0 : 1, rng) : form(v, i % 4 ? 'pp' : 'past', rng)));
      return { ...base, questions: shuffle([...qs, ...take(pairItems(zone), 2, rng).map(i => pair(zone, i, rng))], rng) };
    }
  }
}
