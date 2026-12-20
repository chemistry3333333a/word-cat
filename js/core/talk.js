// 상황 말하기: 의사소통 기능(부탁, 허락, 제안…)별 상황을 골라 낸다. 단어장 기록과는 따로 stats.talk에 남긴다
import { TALK } from './talk-data.js';

const SMALL = new Set(['a', 'an', 'the', 'my', 'your', 'me', 'us']);
const QUESTION = /^(can|could|would|will|may|shall|why|how|are)\b/i;

const sentence = (frame, tail) => `${frame} ${tail}${QUESTION.test(frame) ? '?' : '.'}`;

function situation(fn, item, i) {
  const [ask, tail, ko, extra] = item;
  const frames = extra === 'ask' ? fn.asks : fn.frames;
  const answers = frames.map(frame => ({ frame, ex: sentence(frame, frame === 'How about' ? tail.replace(/^\S+/, extra) : tail) }));
  return {
    key: `talk:${fn.id}${i}`, fn: fn.id, name: fn.name, ask, answers,
    frame: sentence(frames[0], '~'), hints: tail.split(' ').filter(w => !SMALL.has(w)),
    en: answers[0].ex, ex: answers[0].ex, exKo: ko, ko: [ko], // 결과 화면에서 단어처럼 보여 준다
  };
}
export const SITUATIONS = TALK.flatMap(fn => fn.items.map((item, i) => situation(fn, item, i)));

const recordOf = (state, key) => state.stats.talk?.[key];

export function recordTalk(state, answers) {
  const all = (state.stats.talk ||= {});
  for (const a of answers) {
    const r = (all[a.key] ||= { right: 0, wrong: 0, missed: false });
    r[a.correct ? 'right' : 'wrong'] += 1;
    r.missed = !a.correct; // 마지막에 틀렸는지
  }
}

// 기능마다 한 상황씩. 많이 틀린 기능일수록 잘 뽑히고, 그 안에서는 틀린 것 → 안 해 본 것 순서로
export function pickSituations(state, n, rng = Math.random) {
  const groups = TALK.map(fn => {
    const items = SITUATIONS.filter(s => s.fn === fn.id);
    const sum = k => items.reduce((t, s) => t + (recordOf(state, s.key)?.[k] || 0), 0);
    const tries = sum('right') + sum('wrong');
    return { items, weight: 1 + (tries ? 4 * sum('wrong') / tries : 0) };
  });
  const out = [];
  while (out.length < n && groups.length) {
    let at = rng() * groups.reduce((t, g) => t + g.weight, 0), k = 0;
    while (k < groups.length - 1 && (at -= groups[k].weight) >= 0) k += 1;
    const [{ items }] = groups.splice(k, 1);
    const turn = s => { const r = recordOf(state, s.key); return r?.missed ? -1 : r ? r.right + r.wrong : 0; };
    out.push(items.map(s => ({ s, t: turn(s), r: rng() })).sort((a, b) => a.t - b.t || a.r - b.r)[0].s);
  }
  return out;
}
