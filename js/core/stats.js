import { daysBetween } from './date.js';

// 자동 백업: settings.backupEvery일마다(1·3·7, 0 = 끔) 백업 파일을 저장하라고 알려 준다
export const BACKUP_EVERY_DAYS = 7;
export const BACKUP_CHOICES = [1, 3, 7, 0];
const everyOf = state => (BACKUP_CHOICES.includes(state.settings.backupEvery) ? state.settings.backupEvery : BACKUP_EVERY_DAYS);

export function backupDue(state, today) {
  const every = everyOf(state);
  if (!every) return false;
  const last = state.settings.lastBackupAt;
  const from = last || state.profile.createdAt;
  // 마지막 백업 뒤로 공부한 날이 없으면 저장할 것도 없다
  const studied = Object.keys(state.days).some(d => (last ? d >= last : true) && d <= today && state.days[d]?.rounds > 0);
  return !!from && studied && daysBetween(from, today) >= every;
}

// 오늘 공부한 기록이 있고 백업할 때가 됐으면, 공부를 마친 뒤 저장하자고 권한다('나중에'를 누른 날은 다시 묻지 않음)
//   백업한 적이 없으면 첫날부터 권한다
export function backupPromptDue(state, today) {
  const every = everyOf(state);
  if (!every || state.settings.backupSnoozed === today) return false;
  if (!((state.days[today]?.rounds || 0) > 0)) return false;
  const last = state.settings.lastBackupAt;
  return !last || daysBetween(last, today) >= every;
}

import { addDays } from './date.js';
import { lookupWord } from './words.js';

const dates = (today, days) => Array.from({ length: days }, (_, i) => addDays(today, i - days + 1));

export function dailySeries(state, today, days = 14) {
  return dates(today, days).map(date => {
    const d = state.days[date] || {};
    return {
      date,
      newCount: (d.newKeys || []).length,
      reviewCount: (d.reviewKeys || []).length,
      rounds: d.rounds || 0,
      minutes: Math.round((d.seconds || 0) / 60),
      goalMet: !!d.goalMet,
    };
  });
}

export function accuracySeries(state, today, days = 14) {
  return dates(today, days).map(date => {
    const d = state.days[date];
    return { date, accuracy: d && d.total ? d.correct / d.total : null };
  });
}

export function topWrongWords(state, basicIndex, n = 20) {
  return Object.entries(state.progress)
    .filter(([, p]) => (p.wrong || 0) > 0)
    .sort((a, b) => b[1].wrong - a[1].wrong || (a[1].right || 0) - (b[1].right || 0))
    .slice(0, n)
    .map(([k, p]) => ({ word: lookupWord(state, k, basicIndex) || { key: k, en: k, ko: [] }, wrong: p.wrong, right: p.right || 0 }));
}

export function gamePlayCounts(state) {
  const out = {};
  for (const d of Object.values(state.days)) for (const [g, n] of Object.entries(d.games || {})) out[g] = (out[g] || 0) + n;
  return out;
}

export function knownCount(state) {
  return Object.values(state.progress).filter(p => p.status === 'known').length;
}
