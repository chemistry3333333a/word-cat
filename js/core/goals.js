import { addDays, daysBetween } from './date.js';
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

// 연속 출석 보호권: 7일 연속마다 1개(최대 2개, 처음 1개는 선물). 빠진 날마다 하나씩 저절로 쓰인다
// 모자라면 하나도 쓰지 않고 연속 출석만 새로 시작한다. shieldedTo: 보호권으로 지켜진 마지막 날
export const SHIELD_MAX = 2;

// 지난 목표 달성(또는 지켜진 날) 뒤로 빠진 날 수. 오늘은 아직 빠진 게 아니다. 이어 온 기록이 없으면 null
function missedDays(state, today) {
  const { streak, lastGoalDay, shieldedTo } = state.stats;
  if (!streak || !lastGoalDay || lastGoalDay > today) return null;
  const last = shieldedTo && shieldedTo > lastGoalDay && shieldedTo < today ? shieldedTo : lastGoalDay;
  return Math.max(0, daysBetween(last, today) - 1);
}

export function currentStreak(state, today) {
  const missed = missedDays(state, today);
  return missed !== null && missed <= state.stats.shields ? state.stats.streak : 0;
}

// 앱을 열 때와 목표를 채울 때 부른다. 반환: 이번에 쓴 개수
export function useShields(state, today) {
  const missed = missedDays(state, today), st = state.stats;
  if (!missed || missed > st.shields) return 0;
  st.shields -= missed;
  st.shieldedTo = addDays(today, -1);
  return missed;
}

// 어제까지를 보호권이 지켜 줬는지(홈에서 알려 준다)
export const shieldSaved = (state, today) => state.stats.shieldedTo === addDays(today, -1) && currentStreak(state, today) > 0;

export function markGoalIfMet(state, today, basicIndex = null) {
  const day = state.days[today];
  if (!day || day.goalMet || !dayProgress(state, today, basicIndex).met) return { justMet: false, chest: false };
  day.goalMet = true;
  const st = state.stats;
  useShields(state, today);
  st.streak = st.lastGoalDay === today ? st.streak : currentStreak(state, today) + 1;
  st.lastGoalDay = today;
  st.xp += GOAL_BONUS_XP;
  day.xp = (day.xp || 0) + GOAL_BONUS_XP;
  const chest = st.streak > 0 && st.streak % GOAL_CHEST_EVERY === 0;
  if (chest) st.chests.push({ day: today, opened: false });
  const shield = chest && st.shields < SHIELD_MAX;
  if (shield) st.shields += 1;
  return { justMet: true, chest, shield };
}
