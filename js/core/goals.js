import { addDays } from './date.js';

export const GOAL_CHEST_EVERY = 7;
export const GOAL_BONUS_XP = 50;

export function dayProgress(state, today) {
  const g = state.settings.goal;
  const d = state.days[today] || {};
  let parts;
  if (g.mode === 'minutes') parts = [{ label: '시간', done: Math.floor((d.seconds || 0) / 60), target: g.minutes }];
  else if (g.mode === 'rounds') parts = [{ label: '판 수', done: d.rounds || 0, target: g.rounds }];
  else parts = [
    { label: '새 단어', done: (d.newKeys || []).length, target: g.newWords },
    { label: '복습', done: (d.reviewKeys || []).length, target: g.reviewWords },
  ];
  const r = p => (p.target <= 0 ? 1 : Math.min(1, p.done / p.target));
  const ratio = parts.reduce((a, p) => a + r(p), 0) / parts.length;
  return { mode: g.mode, parts, ratio, met: parts.every(p => r(p) >= 1) };
}

export function currentStreak(state, today) {
  const last = state.stats.lastGoalDay;
  return last === today || last === addDays(today, -1) ? state.stats.streak : 0;
}

export function markGoalIfMet(state, today) {
  const day = state.days[today];
  if (!day || day.goalMet || !dayProgress(state, today).met) return { justMet: false, chest: false };
  day.goalMet = true;
  const st = state.stats;
  st.streak = st.lastGoalDay === addDays(today, -1) ? st.streak + 1 : st.lastGoalDay === today ? st.streak : 1;
  st.lastGoalDay = today;
  st.xp += GOAL_BONUS_XP;
  day.xp = (day.xp || 0) + GOAL_BONUS_XP;
  const chest = st.streak > 0 && st.streak % GOAL_CHEST_EVERY === 0;
  if (chest) st.chests.push({ day: today, opened: false });
  return { justMet: true, chest };
}
