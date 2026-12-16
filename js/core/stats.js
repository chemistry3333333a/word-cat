import { daysBetween } from './date.js';

export const BACKUP_EVERY_DAYS = 7;

export function backupDue(state, today) {
  const from = state.settings.lastBackupAt || state.profile.createdAt;
  return !!from && daysBetween(from, today) >= BACKUP_EVERY_DAYS;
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
