// 회화 역할극(RP): 우리말로 적힌 내 대사를 보고 영어로 말하며 대화를 이어 간다. 정답은 틀로 적어 여러 가지를 인정한다
// 기록은 단어장과 따로 stats.scenes에 남긴다
import { SCENES } from './scene-data.js';
import { phraseKeys } from './speech.js';
import { shuffle } from './choices.js';

// '(a|b) c' → ['a c', 'b c']. 괄호 안에 괄호는 쓰지 않는다
export function expand(pattern) {
  const m = pattern.match(/\(([^()]*)\)/);
  if (!m) { const t = pattern.replace(/\s+/g, ' ').trim(); return [t[0].toUpperCase() + t.slice(1)]; }
  return m[1].split('|').flatMap(x => expand(pattern.slice(0, m.index) + x + pattern.slice(m.index + m[0].length)));
}
const macro = p => (p[0] !== '@' ? [p] : [
  `(I'd like|I want|I'll have|I'll take|I'll get|I need|Please give me|I want to buy|I'd like to buy) ${p.slice(1)}, please.`,
  `(Can|Could|May) I (have|get|buy) ${p.slice(1)}, please?`,
]);

export const TURNS = SCENES.flatMap(s => s.turns.map(([theirs, theirsKo, ko, patterns], i) => {
  const groups = patterns.flatMap(macro).map(expand), ex = groups[0][0];
  return {
    key: `scene:${s.id}${i}`, scene: s.id, face: s.face, role: s.role, theirs, theirsKo, say: ko,
    answers: [...new Set(groups.flat())], also: groups.slice(1).map(g => g[0]), hints: phraseKeys(ex),
    end: i === s.turns.length - 1 ? s.end : null, ex, exKo: ko, en: ex, ko: [ko], // 결과 화면에서 단어처럼 보여 준다
  };
}));
export const turnsOf = id => TURNS.filter(t => t.scene === id);

// 상황마다: done 마지막에 맞힌 대사 수, tries 해 본 횟수, missed 마지막에 틀린 것이 있는지
export function sceneList(state) {
  const all = state.stats.scenes || {};
  return SCENES.map(s => {
    const recs = turnsOf(s.id).map(t => all[t.key]).filter(Boolean);
    return { ...s, total: s.turns.length, done: recs.filter(r => !r.missed).length, tries: recs.reduce((n, r) => n + r.right + r.wrong, 0), missed: recs.some(r => r.missed) };
  });
}

// 추천: 안 해 본 상황(쉬운 것부터) → 틀린 대사가 있는 상황 → 가장 적게 해 본 상황
export function nextScene(state, rng = Math.random) {
  const rank = s => (!s.tries ? s.level : s.missed ? 10 : 20);
  return shuffle(sceneList(state), rng).sort((a, b) => rank(a) - rank(b) || a.tries - b.tries)[0].id;
}
export const pickScene = (state, n, rng) => turnsOf(nextScene(state, rng));

export function recordScene(state, answers) {
  const all = (state.stats.scenes ||= {});
  for (const a of answers) {
    const r = (all[a.key] ||= { right: 0, wrong: 0, missed: false });
    r[a.correct ? 'right' : 'wrong'] += 1;
    r.missed = !a.correct;
  }
}
