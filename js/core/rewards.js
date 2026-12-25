import { dayOfWeek, isWeekend, weekKey } from './date.js';
import { applyAnswer, ensureDay } from './progress.js';
import { markGoalIfMet } from './goals.js';

export const LEARN_GAMES = ['E', 'K', 'Z'];
export const DOUBLE_XP_DAY = 3; // 수요일
export const LOWER_IS_BETTER = ['B'];

function updateBest(state, result) {
  if (typeof result.score !== 'number') return false;
  const best = state.stats.best;
  const prev = best[result.gameId];
  const better = prev === undefined || (LOWER_IS_BETTER.includes(result.gameId) ? result.score < prev : result.score > prev);
  if (better) best[result.gameId] = result.score;
  return better;
}

const scored = r => r.answers.filter(a => a.kind === 'answer' || a.kind === 'known');

export function accuracy(result) {
  const a = scored(result);
  if (!a.length) return 1;
  return a.reduce((s, x) => s + (x.correct ? (x.hint ? 0.5 : 1) : 0), 0) / a.length;
}

export function starsFor(result) {
  const acc = accuracy(result);
  return acc >= 0.9 ? 3 : acc >= 0.7 ? 2 : 1;
}

// 피버 타임에 맞힌 문제는 한 번 더 센다(맞힌 수보다 많을 수는 없다)
export const feverBonus = result => Math.min(result.feverHits || 0, scored(result).filter(a => a.correct).length);

export function xpFor(result, today) {
  const base = (scored(result).filter(a => a.correct).length + feverBonus(result)) * 2 + 10;
  return dayOfWeek(today) === DOUBLE_XP_DAY ? base * 2 : base;
}

export function levelFromXp(xp) {
  let level = 1, rest = xp;
  while (rest >= 50 * level) { rest -= 50 * level; level++; }
  return { level, into: rest, need: 50 * level };
}

export function applyRound(state, result, today, basicIndex = null) {
  const isLearnGame = LEARN_GAMES.includes(result.gameId);
  const day = ensureDay(state, today);
  const before = levelFromXp(state.stats.xp).level;
  // apart: 동사 지도처럼 단어장과 따로 기록하는 판
  if (!result.apart) for (const a of result.answers) applyAnswer(state, a, today, { isLearnGame, gameId: result.gameId });

  const sc = scored(result);
  day.rounds += 1;
  day.seconds += Math.round(result.seconds || 0);
  day.correct += sc.filter(a => a.correct).length;
  day.total += sc.length;
  day.games[result.gameId] = (day.games[result.gameId] || 0) + 1;
  // 게임별 맞힌 수(부모님 기록)
  const score = ((day.scores ||= {})[result.gameId] ||= { right: 0, total: 0 });
  score.right += sc.filter(a => a.correct).length;
  score.total += sc.length;
  day.lastGame = result.gameId; // 바로 시작: 배우기 다음엔 게임으로

  const stars = starsFor(result);
  // 보물상자의 XP 2배 티켓: 남아 있으면 이번 판 XP를 한 번 더 준다
  const baseXp = xpFor(result, today);
  const boostXp = state.stats.xpBoost > 0 ? baseXp : 0;
  if (boostXp) state.stats.xpBoost -= 1;
  const xp = baseXp + boostXp;
  state.stats.stars += stars;
  state.stats.xp += xp;
  day.xp += xp;

  const newBest = updateBest(state, result);
  if (result.bossWin) {
    const wk = weekKey(today);
    if (!state.stats.bossWins.includes(wk)) { state.stats.bossWins.push(wk); state.stats.chests.push({ day: today, opened: false }); }
  }
  const goal = markGoalIfMet(state, today, basicIndex);
  const levelUp = levelFromXp(state.stats.xp).level > before;
  result.newBest = newBest;
  const feverXp = feverBonus(result) * 2 * (dayOfWeek(today) === DOUBLE_XP_DAY ? 2 : 1);
  return { stars, xp, levelUp, goal, newBest, feverXp, boostXp, boostLeft: state.stats.xpBoost || 0 };
}

export function activeEvents(state, today) {
  return {
    doubleXp: dayOfWeek(today) === DOUBLE_XP_DAY,
    bossOpen: isWeekend(today),
    bossBeaten: state.stats.bossWins.includes(weekKey(today)),
    chestReady: state.stats.chests.some(c => !c.opened),
  };
}
