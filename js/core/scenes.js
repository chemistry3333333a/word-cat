// 회화 역할극(RP): 우리말로 적힌 내 대사를 보고 영어로 말하며 대화를 이어 간다. 정답은 틀로 적어 여러 가지를 인정한다
// 기록은 단어장과 따로 stats.scenes에 남긴다
import { SCENES } from './scene-data.js';
import { phraseKeys } from './speech.js';
import { shuffle } from './choices.js';
import { addDays } from './date.js';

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
    key: `scene:${s.id}${i}`, scene: s.id, place: `${s.emoji} ${s.name}`, face: s.face, role: s.role, theirs, theirsKo, say: ko,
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

// 틀린 대사는 내일(상자 0) → 맞히면 3일 뒤 → 7일 뒤 → 졸업. 옛 기록(missed만 있고 due 없음)은 지금 말할 차례로 본다
const GAPS = [1, 3, 7];
const dueOf = r => r?.due ?? (r?.missed ? '' : null);
const isDue = (r, today) => dueOf(r) !== null && dueOf(r) <= today;
function schedule(r, a, today) {
  if (!a.correct) { r.box = 0; r.due = addDays(today, GAPS[0]); return; }
  if (!isDue(r, today)) return; // 정한 날보다 먼저 맞힌 것은 치지 않는다
  if (a.hint) { r.box ||= 0; r.due = addDays(today, 1); return; } // 반만 인정(힌트·'내 말도 비슷해'): 상자는 그대로, 내일 한 번 더
  r.box = (r.box || 0) + 1;
  if (r.box < GAPS.length) r.due = addDays(today, GAPS[r.box]);
  else { delete r.box; delete r.due; }
}

export function recordScene(state, answers, today) {
  const all = (state.stats.scenes ||= {});
  for (const a of answers) {
    const r = (all[a.key] ||= { right: 0, wrong: 0, missed: false });
    if (today) schedule(r, a, today); // missed를 고치기 전에: 옛 기록인지 알아야 한다
    r[a.correct ? 'right' : 'wrong'] += 1;
    r.missed = !a.correct;
  }
}

// 오늘 다시 말해 볼 대사(틀렸던 것을 며칠 간격으로). 홈 카드와 #play/RP?again=1이 쓴다
// 가장 오래 밀린 것부터. 앞뒤 대화 없이 한 마디만 하므로 장면을 닫는 말(end)은 뺀다
export function dueLines(state, today, n = 3) {
  const all = state.stats.scenes || {}, at = t => dueOf(all[t.key]);
  return TURNS.filter(t => isDue(all[t.key], today)).sort((a, b) => (at(a) < at(b) ? -1 : at(a) > at(b) ? 1 : 0)).slice(0, n).map(t => ({ ...t, again: true, end: null }));
}
