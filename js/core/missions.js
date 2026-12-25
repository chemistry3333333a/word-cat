// 오늘의 미션: 날마다 바뀌는 작은 일 3개(가볍게 하나, 게임 종류 하나, 도전 하나)
// 그날 처음 볼 때 정해서 days[날짜].missions에 [{ id, n, done }]로 적어 둔다. 하나마다 별, 셋 다 하면 보물상자
import { addDays } from './date.js';
import { ensureDay, pickNewWords, reviewCandidates } from './progress.js';
import { GAMES, GROUPS, gameAvailability, pickGame } from './games.js';
import { GRAMMAR_GAMES, GRAMMAR_BOSSES } from './grammar-sets.js';
import { VERB_GAMES } from './verb-map.js';

export const MISSION_STARS = 3;
export const MISSION_GROUPS = ['quiz', 'speed', 'spell', 'listen', 'build', 'read']; // 말하기는 뺀다(밖에서는 하기 어렵다)

const groupOf = r => GAMES[r.gameId]?.group;
const scored = r => r.answers.filter(a => a.kind === 'answer' || a.kind === 'known');
// 배우기 카드는 틀릴 일이 없어서 도전으로 치지 않는다
const isGame = r => groupOf(r) !== 'learn' && r.gameId !== 'VC';

export function bestRun(answers) {
  let run = 0, best = 0;
  for (const a of answers) { run = a.correct ? run + 1 : 0; best = Math.max(best, run); }
  return best;
}

// value(지금까지, 이번 판, 오늘 기록) → 새 진행 수. can: 오늘 할 수 있는 미션인지
const def = (slot, id, icon, text, target, go, value, can = () => true) => ({ slot, id, icon, text, target, go, value, can });
const LIST = [
  def('easy', 'rounds', '🎮', '아무 게임이나 3판 하기', 3, '#play/quick', n => n + 1),
  def('easy', 'kinds', '🎲', '서로 다른 게임 2가지 하기', 2, '#games', (n, r, day) => Object.keys(day.games).length),
  def('easy', 'right', '✅', '문제 15개 맞히기', 15, '#play/quick', (n, r) => n + scored(r).filter(a => a.correct).length),
  def('easy', 'new', '🌱', '새 단어 5개 배우기', 5, '#play/group-learn', (n, r, day) => day.newKeys.length,
    ({ state, basicIndex, today }) => pickNewWords(state, basicIndex, 5, today).length >= 5),
  def('easy', 'review', '🔁', '배운 단어 5개 다시 맞히기', 5, '#play/due', (n, r, day) => day.reviewKeys.length,
    ({ state, basicIndex, av }) => reviewCandidates(state, basicIndex).filter(w => (state.progress[w.key]?.status ?? 'new') !== 'new').length >= 8 && av.A.ok),
  ...GROUPS.filter(g => MISSION_GROUPS.includes(g.id)).map(g =>
    def('group', `g-${g.id}`, g.emoji, `${g.name} 게임 한 판 하기`, 1, `#play/group-${g.id}`, (n, r) => n + (groupOf(r) === g.id ? 1 : 0),
      ({ av }) => !!pickGame({ mode: 'group', group: g.id }, av))),
  def('dare', 'run', '🔥', '한 판에서 5문제 연달아 맞히기', 5, '#games', (n, r) => Math.max(n, isGame(r) ? bestRun(scored(r)) : 0)),
  def('dare', 'stars', '🌟', '게임에서 별 3개 받기', 3, '#games', (n, r) => Math.max(n, isGame(r) ? r.stars : 0)),
  def('dare', 'grammar', '🧭', '문법 게임 한 판 하기', 1, '#grammar', (n, r) => n + (GRAMMAR_GAMES[r.gameId] || GRAMMAR_BOSSES[r.gameId] ? 1 : 0)),
  def('dare', 'verb', '🏃', '동사 지도에서 한 판 하기', 1, '#verbmap', (n, r) => n + (VERB_GAMES[r.gameId] ? 1 : 0)),
];
export const MISSIONS = Object.fromEntries(LIST.map(m => [m.id, m]));
export const SLOTS = ['easy', 'group', 'dare'];

// 오늘 미션 3개. 아직 없으면 골라서 적는다(어제 나온 것은 되도록 피한다)
export function todayMissions(state, basicIndex, today, { rng = Math.random, hasVoice = true } = {}) {
  const day = ensureDay(state, today);
  if (!day.missions) {
    const env = { state, basicIndex, today, av: gameAvailability(state, basicIndex, today, { hasVoice, hasMic: false }) };
    const before = (state.days[addDays(today, -1)]?.missions || []).map(m => m.id);
    day.missions = SLOTS.map(slot => {
      const can = LIST.filter(m => m.slot === slot && m.can(env)), fresh = can.filter(m => !before.includes(m.id));
      const pool = fresh.length ? fresh : can;
      return { id: pool[Math.floor(rng() * pool.length)].id, n: 0, done: false };
    });
  }
  const list = day.missions.filter(m => MISSIONS[m.id]).map(m => ({ ...MISSIONS[m.id], n: Math.min(m.n, MISSIONS[m.id].target), done: m.done }));
  return { list, left: list.filter(m => !m.done).length, chest: !!day.missionChest };
}

// 한 판이 끝나고 applyRound 다음에 부른다. 반환: 이번 판에 끝낸 미션과 보물상자를 받았는지
export function advanceMissions(state, basicIndex, today, result, stars, opts = {}) {
  todayMissions(state, basicIndex, today, opts);
  const day = state.days[today], round = { ...result, stars }, finished = [];
  for (const m of day.missions) {
    const d = MISSIONS[m.id];
    if (!d || m.done) continue;
    m.n = Math.min(d.target, d.value(m.n, round, day));
    if (m.n < d.target) continue;
    m.done = true;
    state.stats.stars += MISSION_STARS;
    finished.push(d);
  }
  const chest = finished.length > 0 && !day.missionChest && day.missions.every(m => m.done || !MISSIONS[m.id]);
  if (chest) { day.missionChest = true; state.stats.chests.push({ day: today, opened: false }); }
  return { finished, chest };
}
