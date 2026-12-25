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

// ── 최근 7일 요약(기록 확인) ──
// 익힌 날(knownOn)은 나중에 생긴 기록이다: 이날부터 적히기 시작했다고 본다(없으면 null)
// 그 뒤에 다시 틀린 단어도 센다: 빼면 지난주 숫자만 줄어서 늘어난 것처럼 보인다
function knownSince(state) {
  const marks = Object.values(state.progress).map(p => p.knownOn).concat(Object.keys(state.days).filter(d => state.days[d]?.scores));
  return marks.filter(Boolean).sort()[0] || null;
}

// end까지 days일 동안: days 공부한 날, minutes, newWords, known 새로 익힌 단어(기록 전이면 null), knownFrom 중간부터 셌으면 그 날짜, accuracy(답이 없으면 null)
export function periodSummary(state, end, days = 7) {
  const range = dates(end, days), from = range[0];
  const studied = range.filter(d => state.days[d]?.rounds > 0);
  const sum = f => range.reduce((n, d) => n + (f(state.days[d] || {}) || 0), 0);
  const since = knownSince(state), total = sum(d => d.total);
  const tracked = !!since && since <= end;
  return {
    from, to: end, days: studied.length,
    minutes: Math.round(sum(d => d.seconds) / 60),
    newWords: sum(d => d.newKeys?.length),
    known: tracked ? Object.values(state.progress).filter(p => p.knownOn >= from && p.knownOn <= end).length : null,
    knownFrom: tracked && studied.length && since > studied[0] ? since : null,
    accuracy: total ? sum(d => d.correct) / total : null,
  };
}

// 최근 7일과 그 전 7일. change는 늘어난 만큼(+/-), 견줄 기록이 없는 항목은 null. 그 전에 공부한 날이 없으면 change 자체가 null
export function weekCompare(state, today) {
  const now = periodSummary(state, today), prev = periodSummary(state, addDays(today, -7));
  if (!prev.days) return { now, prev: null, change: null };
  const diff = k => (now[k] === null || prev[k] === null ? null : now[k] - prev[k]);
  return { now, prev, change: {
    days: diff('days'), minutes: diff('minutes'), newWords: diff('newWords'),
    known: now.knownFrom || prev.knownFrom ? null : diff('known'),
    accuracy: now.accuracy === null || prev.accuracy === null ? null : Math.round(now.accuracy * 100) - Math.round(prev.accuracy * 100),
  } };
}

// 지금 약한 단어: 아직 못 익혔고 최근 14일 안에 틀린 것. 많이 틀린 것부터, 같으면 최근에 틀린 것부터
export function weakWords(state, basicIndex, today, n = 20, days = 14) {
  const from = addDays(today, 1 - days);
  return Object.entries(state.progress)
    .filter(([, p]) => p.status !== 'known' && (p.wrong || 0) > 0 && p.lastWrongOn >= from && p.lastWrongOn <= today)
    .sort((a, b) => b[1].wrong - a[1].wrong || b[1].lastWrongOn.localeCompare(a[1].lastWrongOn))
    .slice(0, n)
    .map(([k, p]) => ({ word: lookupWord(state, k, basicIndex) || { key: k, en: k, ko: [] }, wrong: p.wrong, lastWrongOn: p.lastWrongOn }));
}

// 말하기·읽기 놀이: 묶음마다 최근 7일 판 수와 정답률. scores가 없는 날은 판 수만 센다(정답률 null)
export const PLAY_GROUPS = { speak: ['T', 'U', 'V', 'W', 'RP'], restaurant: ['RS', 'RL'], detective: ['DT', 'DL'] };
export function playResults(state, today, days = 7) {
  const range = dates(today, days).map(d => state.days[d] || {});
  const of = ids => {
    const sum = f => range.reduce((n, d) => n + ids.reduce((m, id) => m + (f(d, id) || 0), 0), 0);
    const total = sum((d, id) => d.scores?.[id]?.total);
    return { rounds: sum((d, id) => d.games?.[id]), accuracy: total ? sum((d, id) => d.scores?.[id]?.right) / total : null };
  };
  return Object.entries(PLAY_GROUPS).map(([id, ids]) => ({ id, ...of(ids), games: ids.map(g => ({ id: g, ...of([g]) })).filter(g => g.rounds) }));
}

// 역할극 진행: 끝까지 맞힌 상황 / 해 보는 중인 상황 / 전체
export function sceneProgress(list) {
  const done = list.filter(s => s.total && s.done >= s.total).length;
  return { done, started: list.filter(s => s.tries > 0).length - done, total: list.length };
}
