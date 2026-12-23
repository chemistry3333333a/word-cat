import { addDays } from './date.js';
import { reviewPlan, newWordsLeft } from './progress.js';

export const GOAL_CHEST_EVERY = 7;
export const GOAL_BONUS_XP = 50;

// basicIndex가 있으면 실제로 할 수 있는 만큼으로 목표를 낮춘다(작은 단어장에서도 달성 가능하게)
export function dayProgress(state, today, basicIndex = null) {
  const g = state.settings.goal;
  const d = state.days[today] || {};
  let parts, plan = null;
  if (g.mode === 'minutes') parts = [{ label: '시간', done: Math.floor((d.seconds || 0) / 60), target: g.minutes }];
  else if (g.mode === 'rounds') parts = [{ label: '판 수', done: d.rounds || 0, target: g.rounds }];
  else {
    const doneNew = (d.newKeys || []).length;
    let doneReview = (d.reviewKeys || []).length;
    let newTarget = Math.min(g.newWords, g.newCap);
    let reviewTarget = g.reviewWords;
    if (basicIndex) {
      plan = reviewPlan(state, basicIndex, today);
      newTarget = Math.min(plan.newWords, doneNew + newWordsLeft(state, basicIndex));
      reviewTarget = plan.target;
      doneReview = plan.done;
    }
    parts = [
      { label: '새 단어', done: doneNew, target: newTarget },
      { label: '복습', done: doneReview, target: reviewTarget },
    ];
  }
  const r = p => (p.target <= 0 ? 1 : Math.min(1, p.done / p.target));
  const ratio = parts.reduce((a, p) => a + r(p), 0) / parts.length;
  return { mode: g.mode, parts, eased: !!plan?.eased, dueLeft: plan?.due || 0, ratio, met: parts.every(p => r(p) >= 1) };
}

export function currentStreak(state, today) {
  const last = state.stats.lastGoalDay;
  return last === today || last === addDays(today, -1) ? state.stats.streak : 0;
}

export function markGoalIfMet(state, today, basicIndex = null) {
  const day = state.days[today];
  if (!day || day.goalMet || !dayProgress(state, today, basicIndex).met) return { justMet: false, chest: false };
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
